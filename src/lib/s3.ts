import {
  S3Client,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3CredsMissing =
  !process.env.AWS_REGION ||
  !process.env.AWS_ACCESS_KEY_ID ||
  !process.env.AWS_SECRET_ACCESS_KEY ||
  !process.env.AWS_S3_BUCKET;

/** Returns a pre-signed PUT URL and the resulting public read URL.
 *  Falls back to a local `/api/uploads/local` handler when AWS credentials
 *  are not configured (useful for local development). */
export async function getPresignedUploadUrl(
  key: string,
  contentType: string = "image/jpeg"
): Promise<{ uploadUrl: string; publicUrl: string }> {
  if (s3CredsMissing) {
    // Local-dev fallback: client PUTs to our own API route which saves to
    // public/uploads/<key> and serves it back as a static asset.
    const encodedKey = encodeURIComponent(key);
    const uploadUrl = `/api/uploads/local?key=${encodedKey}&contentType=${encodeURIComponent(contentType)}`;
    const publicUrl = `/uploads/${key}`;
    return { uploadUrl, publicUrl };
  }

  const s3 = new S3Client({
    region: process.env.AWS_REGION!,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });

  const BUCKET = process.env.AWS_S3_BUCKET!;
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 }); // 5 min
  const publicUrl = `https://${BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

  return { uploadUrl, publicUrl };
}
