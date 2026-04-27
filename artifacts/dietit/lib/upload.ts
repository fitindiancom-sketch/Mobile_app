import { requestUploadUrl } from "@workspace/api-client-react";

export type UploadAsset = {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
};

export async function uploadFileToObjectStorage(asset: UploadAsset): Promise<string> {
  const name = asset.fileName ?? `meal-${Date.now()}.jpg`;
  const contentType = asset.mimeType ?? "image/jpeg";

  const blob = await fetchAsBlob(asset.uri);
  const size = blob.size ?? 0;

  const { uploadURL, objectPath } = await requestUploadUrl({ name, contentType, size });

  const res = await fetch(uploadURL, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upload failed (${res.status}): ${text || res.statusText}`);
  }
  return objectPath;
}

async function fetchAsBlob(uri: string): Promise<Blob> {
  const r = await fetch(uri);
  return await r.blob();
}
