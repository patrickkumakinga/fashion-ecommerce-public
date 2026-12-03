
import ImageKit from "@imagekit/nodejs";

const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

if (!privateKey) {
  throw new Error("IMAGEKIT_PRIVATE_KEY est introuvable.");
}

const imagekit = new ImageKit({
  privateKey,
});

export default imagekit;
