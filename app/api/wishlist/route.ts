import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import Product from "@/models/Product";

const PRODUCT_PROJECTION =
  "title slug brand category subCategory price discountPrice basePrice salePrice images sizes colors variants isNewArrival isFeatured isBulkAvailable moq bulkPricing isActive";

async function findSessionUser(session: any, populateWishlist = false) {
  if (!session?.user) return null;
  const userId = (session.user as any).id;
  const email = session.user.email ? String(session.user.email).toLowerCase() : null;

  let user: any = null;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    const q = User.findById(userId);
    user = populateWishlist ? await q.populate({ path: "wishlist", select: PRODUCT_PROJECTION }).lean() : await q;
  }

  if (!user && email) {
    const q = User.findOne({ email });
    user = populateWishlist ? await q.populate({ path: "wishlist", select: PRODUCT_PROJECTION }).lean() : await q;
  }

  return user;
}

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get("ids");
    const idsOnly = searchParams.get("idsOnly") === "true";

    const session = await getServerSession(authOptions);
    if (session?.user) {
      if (idsOnly) {
        const user = await findSessionUser(session, false);
        const ids = Array.isArray(user?.wishlist)
          ? user.wishlist.map((id: any) => String(id))
          : [];
        return NextResponse.json({ ids });
      }
      const user = await findSessionUser(session, true);
      const rawList = (user?.wishlist || []) as any[];
      const validProducts = rawList.filter((p) => p && p._id && p.isActive !== false);
      const ids = validProducts.map((p) => String(p._id));

      return NextResponse.json({ wishlist: validProducts, ids });
    }

    // Guest wishlist hydration: fetch live product details for requested IDs
    if (idsParam) {
      const rawIds = idsParam
        .split(",")
        .map((id) => id.trim())
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .slice(0, 100);

      if (rawIds.length === 0) {
        return NextResponse.json({ wishlist: [], ids: [] });
      }

      const products = await Product.find({
        _id: { $in: rawIds },
        isActive: { $ne: false },
      })
        .select(PRODUCT_PROJECTION)
        .lean();

      const ids = products.map((p: any) => String(p._id));
      return NextResponse.json({ wishlist: products, ids });
    }

    return NextResponse.json({ wishlist: [], ids: [] });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch wishlist" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: "Please log in to save items to your wishlist" },
        { status: 401 }
      );
    }

    const { productId } = await req.json();
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json({ error: "Valid productId is required" }, { status: 400 });
    }

    await connectToDatabase();
    const [user, productExists] = await Promise.all([
      findSessionUser(session, false),
      Product.exists({ _id: productId }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (!productExists) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const exists = user.wishlist.some((id: any) => id.toString() === productId);
    if (exists) {
      user.wishlist = user.wishlist.filter((id: any) => id.toString() !== productId);
    } else {
      user.wishlist.push(productId);
    }

    await user.save();

    const ids = user.wishlist.map((id: any) => id.toString());
    return NextResponse.json({
      message: exists ? "Removed from wishlist" : "Added to wishlist",
      isWishlisted: !exists,
      ids,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to toggle wishlist" },
      { status: 500 }
    );
  }
}

// Merge guest wishlist IDs into authenticated customer's wishlist without duplicates
export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { productIds } = await req.json();
    const validInputIds = Array.isArray(productIds)
      ? productIds.filter((id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id))
      : [];

    await connectToDatabase();
    const currentUser = await findSessionUser(session, false);
    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (validInputIds.length > 0) {
      const existingProducts = await Product.find({ _id: { $in: validInputIds } })
        .select("_id")
        .lean();
      const verifiedIds = existingProducts.map((p: any) => p._id);

      if (verifiedIds.length > 0) {
        await User.findByIdAndUpdate(currentUser._id, {
          $addToSet: { wishlist: { $each: verifiedIds } },
        });
      }
    }

    const updatedUser = await User.findById(currentUser._id)
      .populate({ path: "wishlist", select: PRODUCT_PROJECTION })
      .lean();

    const validProducts = ((updatedUser?.wishlist || []) as any[]).filter(
      (p) => p && p._id && p.isActive !== false
    );
    const ids = validProducts.map((p) => String(p._id));

    return NextResponse.json({ wishlist: validProducts, ids });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to merge wishlist" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json({ error: "Valid productId is required" }, { status: 400 });
    }

    await connectToDatabase();
    const currentUser = await findSessionUser(session, false);
    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const updatedUser = await User.findByIdAndUpdate(
      currentUser._id,
      { $pull: { wishlist: productId } },
      { new: true }
    ).lean();

    const ids = ((updatedUser?.wishlist || []) as any[]).map((id) => id.toString());
    return NextResponse.json({ message: "Removed from wishlist", ids });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to remove wishlist item" },
      { status: 500 }
    );
  }
}
