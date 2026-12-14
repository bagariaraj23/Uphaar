import assert from "node:assert/strict";
import { cloudinaryConfigured, deliverStoredImage, mediaPublicId, signedImageUrl } from "./cloudinary";

const previous = {
  cloud: process.env.CLOUDINARY_CLOUD_NAME,
  key: process.env.CLOUDINARY_API_KEY,
  secret: process.env.CLOUDINARY_API_SECRET,
};

function restore() {
  if (previous.cloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
  else process.env.CLOUDINARY_CLOUD_NAME = previous.cloud;
  if (previous.key === undefined) delete process.env.CLOUDINARY_API_KEY;
  else process.env.CLOUDINARY_API_KEY = previous.key;
  if (previous.secret === undefined) delete process.env.CLOUDINARY_API_SECRET;
  else process.env.CLOUDINARY_API_SECRET = previous.secret;
}

delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
assert.equal(cloudinaryConfigured(), false);
assert.equal(signedImageUrl("Uphaar/items/item-1"), "");
assert.equal(mediaPublicId("items", "item-1"), "Uphaar/items/item-1");
assert.equal(mediaPublicId("avatars", "../secrets"), "");
assert.equal(mediaPublicId("items", "a/b"), "");

process.env.CLOUDINARY_CLOUD_NAME = "uphaar-demo";
process.env.CLOUDINARY_API_KEY = "123456789012345";
process.env.CLOUDINARY_API_SECRET = "test-secret-value";
assert.equal(cloudinaryConfigured(), true);
const url = signedImageUrl("Uphaar/items/item-1");
assert.ok(url.startsWith("https://res.cloudinary.com/uphaar-demo/image/authenticated/"));
assert.ok(url.includes("Uphaar/items/item-1"));
assert.equal(signedImageUrl("other/items/item-1"), "");
assert.equal(signedImageUrl("Uphaar/items/item-1/extra"), "");

const sharedRedirect = deliverStoredImage({
  bytes: null,
  type: "image/jpeg",
  publicId: "Uphaar/items/item-1",
  shared: true,
});
assert.equal(sharedRedirect?.status, 302);
assert.equal(sharedRedirect?.headers.get("cache-control"), "private, max-age=300");
assert.ok(sharedRedirect?.headers.get("location")?.includes("res.cloudinary.com"));

const privateRedirect = deliverStoredImage({
  bytes: null,
  type: "image/jpeg",
  publicId: "Uphaar/items/item-1",
  shared: false,
});
assert.equal(privateRedirect?.headers.get("cache-control"), "private, max-age=60");

restore();
console.log("cloudinary checks passed");
