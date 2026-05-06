import { v2 as cloudinary } from "cloudinary";
import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { nanoid } from "nanoid";
import { env } from "../../config/env.js";
import { BadRequestError } from "../../utils/errors.js";

type UploadResult = { url: string; provider: "cloudinary" | "s3" };

function hasCloudinary() {
  return !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

function hasS3() {
  return !!(env.AWS_REGION && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY && env.AWS_S3_BUCKET);
}

export class StorageService {
  private s3: S3Client | null = null;

  constructor() {
    if (hasCloudinary()) {
      cloudinary.config({
        cloud_name: env.CLOUDINARY_CLOUD_NAME!,
        api_key: env.CLOUDINARY_API_KEY!,
        api_secret: env.CLOUDINARY_API_SECRET!
      });
    } else if (hasS3()) {
      this.s3 = new S3Client({
        region: env.AWS_REGION!,
        credentials: {
          accessKeyId: env.AWS_ACCESS_KEY_ID!,
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY!
        }
      });
    } else {
      throw new BadRequestError("No storage configured. Set Cloudinary or AWS S3 env vars.");
    }
  }

  async uploadBuffer(input: { buffer: Buffer; contentType: string; folder: string }): Promise<UploadResult> {
    if (hasCloudinary()) {
      const res = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: input.folder,
            resource_type: "auto"
          },
          (err, result) => {
            if (err || !result) return reject(err);
            return resolve({ secure_url: result.secure_url });
          }
        );
        stream.end(input.buffer);
      });
      return { url: res.secure_url, provider: "cloudinary" };
    }

    if (!this.s3) throw new BadRequestError("S3 not configured");
    const key = `${input.folder}/${nanoid(12)}`;
    const upload = new Upload({
      client: this.s3,
      params: {
        Bucket: env.AWS_S3_BUCKET!,
        Key: key,
        Body: input.buffer,
        ContentType: input.contentType
      }
    });
    await upload.done();
    const url = `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
    return { url, provider: "s3" };
  }
}

