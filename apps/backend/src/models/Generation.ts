import mongoose, { type InferSchemaType } from "mongoose";

const generationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["text_to_image", "text_to_video", "image_to_video"], required: true },
    prompt: { type: String, required: true },
    sourceImageUrl: { type: String, default: "" },

    status: { type: String, enum: ["pending", "processing", "completed", "failed"], default: "pending" },
    error: { type: String, default: "" },

    resultUrl: { type: String, default: "" },
    resultMimeType: { type: String, default: "" },

    jobId: { type: String, required: false, default: "", index: true },
    provider: { type: String, default: "" },
    metadata: { type: Object, default: {} }
  },
  { timestamps: true }
);

export type GenerationDoc = InferSchemaType<typeof generationSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Generation =
  (mongoose.models.Generation as mongoose.Model<GenerationDoc> | undefined) ??
  mongoose.model<GenerationDoc>("Generation", generationSchema);

