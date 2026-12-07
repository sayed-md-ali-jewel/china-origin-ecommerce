import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ addresses: [] });
    }
    await connectToDatabase();
    const user: any = await User.findById((session.user as any).id)
      .select("addresses")
      .lean();
    return NextResponse.json({ addresses: user?.addresses || [] });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load addresses" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const label = String(body.label || "").trim().slice(0, 40);
    const street = String(body.street || "").trim();
    const city = String(body.district || body.city || "").trim();
    const state = String(body.area || body.state || "").trim();
    const postalCode = String(body.postalCode || "").trim();

    if (!street || !city || !state) {
      return NextResponse.json(
        { error: "District, area, and street address are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated: any = await User.findByIdAndUpdate(
      (session.user as any).id,
      {
        $push: {
          addresses: {
            label,
            street,
            city,
            state,
            postalCode: postalCode || "0000",
            country: "Bangladesh",
            isDefault: false,
          },
        },
      },
      { new: true }
    )
      .select("addresses")
      .lean();

    return NextResponse.json({ addresses: updated?.addresses || [] }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to save address" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body.id || "").trim();
    const label = String(body.label || "").trim().slice(0, 40);

    if (!id || !label) {
      return NextResponse.json(
        { error: "Address ID and name are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated: any = await User.findOneAndUpdate(
      { _id: (session.user as any).id, "addresses._id": id },
      { $set: { "addresses.$.label": label } },
      { new: true }
    )
      .select("addresses")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }

    return NextResponse.json({ addresses: updated.addresses || [] });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update address" },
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
    let id = String(searchParams.get("id") || "").trim();
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = String(body?.id || "").trim();
    }

    if (!id) {
      return NextResponse.json(
        { error: "Address ID is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated: any = await User.findByIdAndUpdate(
      (session.user as any).id,
      { $pull: { addresses: { _id: id } } },
      { new: true }
    )
      .select("addresses")
      .lean();

    return NextResponse.json({ addresses: updated?.addresses || [] });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete address" },
      { status: 500 }
    );
  }
}
