import mongoose, { type InferSchemaType } from "mongoose";

const refreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenId: { type: String, required: true, index: true, unique: true },
    tokenHash: { type: String, required: true },
    revokedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

export type RefreshTokenDoc = InferSchemaType<typeof refreshTokenSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const RefreshToken =
  (mongoose.models.RefreshToken as mongoose.Model<RefreshTokenDoc> | undefined) ??
  mongoose.model<RefreshTokenDoc>("RefreshToken", refreshTokenSchema);

