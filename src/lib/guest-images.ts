/**
 * Product pictures for the guest QR page (Google Flow, 3D studio style on
 * white, same look as the wristband). Items without a picture fall back to
 * their icon. Add a file to src/assets/guest/<item id>.webp to use it.
 */
const files = import.meta.glob("../assets/guest/*.{webp,png,jpg}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

const byId: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const id = path.split("/").pop()!.replace(/\.(webp|png|jpg)$/, "");
  byId[id] = url;
}

export function itemImage(id: string): string | undefined {
  return byId[id];
}
