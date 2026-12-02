//this entire thing is vibecoded since im really bad at making encryption
//so horray, it is important for it to be secure and thanks to the partnership with puppet it is

import {
  createCipheriv,
  publicEncrypt,
  constants,
  randomBytes,
} from "node:crypto";

export interface EncryptedPasswordEnvelope {
  wrapped_key: string;
  iv: string;
  ciphertext: string;
  tag: string;
}

function decodePemFromBase64(base64Pem: string): string {
  const pem = Buffer.from(base64Pem.trim(), "base64").toString("utf8");
  if (!pem.includes("BEGIN ") || !pem.includes("END ")) {
    throw new Error("Invalid base64-encoded PEM key");
  }
  return pem;
}

export function encryptPasswordEnvelope(
  plaintextPassword: string,
  aad: string,
): string {
  if (!plaintextPassword) {
    throw new Error("Password must not be empty");
  }

  const publicKeyPem = decodePemFromBase64(
    process.env.GEOMETRY_RAYS_AUTH_PUBLIC_KEY ?? "",
  );
  const aesKey = randomBytes(32);
  const iv = randomBytes(12);

  try {
    const cipher = createCipheriv("aes-256-gcm", aesKey, iv);
    if (aad !== undefined && aad !== "") {
      cipher.setAAD(Buffer.from(aad, "utf8"));
    }

    const ciphertextBuf = Buffer.concat([
      cipher.update(plaintextPassword, "utf8"),
      cipher.final(),
    ]);
    const tagBuf = cipher.getAuthTag();

    const wrappedKeyBuf = publicEncrypt(
      {
        key: publicKeyPem,
        oaepHash: "sha512",
        padding: constants.RSA_PKCS1_OAEP_PADDING,
      },
      aesKey,
    );

    const envelope: EncryptedPasswordEnvelope = {
      wrapped_key: wrappedKeyBuf.toString("base64"),
      iv: iv.toString("base64"),
      ciphertext: ciphertextBuf.toString("base64"),
      tag: tagBuf.toString("base64"),
    };

    return JSON.stringify(envelope);
  } finally {
    aesKey.fill(0);
    iv.fill(0);
  }
}
