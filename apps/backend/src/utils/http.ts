import axios from "axios";

export async function downloadToBuffer(url: string): Promise<{ buffer: Buffer; contentType: string }> {
  const resp = await axios.get<ArrayBuffer>(url, { responseType: "arraybuffer" });
  const contentType = String(resp.headers["content-type"] ?? "application/octet-stream");
  return { buffer: Buffer.from(resp.data), contentType };
}

