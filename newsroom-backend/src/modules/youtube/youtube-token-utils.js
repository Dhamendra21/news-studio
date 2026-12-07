
import crypto from "node:crypto";

const getEncryptionKey = () => {
    const key = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;

    if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
        throw new Error(
            "YOUTUBE_TOKEN_ENCRYPTION_KEY must be a 32-byte hex key"
        );
    }

    return Buffer.from(key, "hex");
};

export const encryptToken = (plainText) => {
    if (!plainText) {
        throw new Error("Token value is required for encryption");
    }

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        getEncryptionKey(),
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(plainText, "utf8"),
        cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return [
        iv.toString("hex"),
        authTag.toString("hex"),
        encrypted.toString("hex"),
    ].join(":");
};

export const decryptToken = (encryptedValue) => {
    const [ivHex, authTagHex, encryptedHex] =
        String(encryptedValue).split(":");

    if (!ivHex || !authTagHex || !encryptedHex) {
        throw new Error("Invalid encrypted token format");
    }

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        getEncryptionKey(),
        Buffer.from(ivHex, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, "hex")),
        decipher.final(),
    ]);

    return decrypted.toString("utf8");
};
