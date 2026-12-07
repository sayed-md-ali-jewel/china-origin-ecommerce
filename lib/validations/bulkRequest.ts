import { z } from "zod";

export const CreateBulkRequestSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().min(5, "Valid phone number is required"),
  company: z.string().optional().default(""),
  product: z.string().min(1, "Product ID is required"),
  estimatedQty: z.number().min(1, "Estimated quantity must be at least 1"),
  message: z.string().optional().default(""),
  logoFile: z.string().optional().default(""),
});

export const UpdateBulkRequestSchema = z.object({
  status: z.enum(["new", "contacted", "quoted", "confirmed", "rejected"]).optional(),
  adminNotes: z.string().optional(),
});

