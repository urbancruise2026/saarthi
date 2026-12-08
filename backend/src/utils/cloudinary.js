// utils/cloudinary.js
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

/**
 * Do Cloudinary accounts:
 *  - default  -> CLOUDINARY_*      (employees, documents, etc.)
 *  - training -> CLOUDINARY_*_01   (sirf training module ke videos / PPT)
 */
const ACCOUNTS = {
  default: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  },
  training: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME_01,
    api_key: process.env.CLOUDINARY_API_KEY_01,
    api_secret: process.env.CLOUDINARY_API_SECRET_01,
  },
};

// Global config = default account (purana code isi par chalta rahega)
cloudinary.config(ACCOUNTS.default);

const getCredentials = (account = "default") => {
  const creds = ACCOUNTS[account];
  if (!creds || !creds.cloud_name || !creds.api_key || !creds.api_secret) {
    throw new Error(`Cloudinary credentials missing for account: ${account}`);
  }
  return creds;
};

const removeLocalFile = (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.error("Temp file delete error:", err);
  }
};

// upload_large ko callback se promise me convert karo (har SDK version me chalta hai)
const uploadLarge = (filePath, options) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader.upload_large(filePath, options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
  });

/**
 * Purana code waisa hi chalega: uploadOnCloudinary(path)
 *
 * Training:
 * uploadOnCloudinary(path, {
 *   account: "training",
 *   folder: "hrms/training/sales/telesales/veh1",
 *   resourceType: "video" | "raw",
 * })
 */
const uploadOnCloudinary = async (localFilePath, options = {}) => {
  const {
    account = "default",
    folder = "hrms/employees",
    resourceType = "auto",
    extra = {},
  } = options;

  try {
    if (!localFilePath) {
      console.error("No local file path provided.");
      return null;
    }

    const uploadOptions = {
      ...getCredentials(account), // is call ke liye account override
      resource_type: resourceType,
      folder,
      ...extra, // e.g. { use_filename: true, unique_filename: true }
    };

    let response;

    // Bade videos ke liye chunked upload (normal upload ~100MB tak hi chalta hai)
    if (resourceType === "video") {
      response = await uploadLarge(localFilePath, {
        ...uploadOptions,
        chunk_size: 6000000, // 6MB chunks
      });
    } else {
      response = await cloudinary.uploader.upload(localFilePath, uploadOptions);
    }

    // Response sahi hai ya nahi, yahin check kar lo
    if (!response?.secure_url || !response?.public_id) {
      console.error(`Cloudinary invalid response (${account}):`, response);
      return null;
    }

    return response;
  } catch (error) {
    console.error(`Cloudinary upload error (${account}):`, error);
    return null;
  } finally {
    removeLocalFile(localFilePath); // success ho ya fail, temp file hata do
  }
};

/**
 * Delete hamesha usi account se karo jisse upload kiya tha.
 * Training: deleteFromCloudinary(publicId, "video", "training")
 */
const deleteFromCloudinary = async (
  publicId,
  resourceType = "video",
  account = "default",
) => {
  try {
    if (!publicId) return null;
    return await cloudinary.uploader.destroy(publicId, {
      ...getCredentials(account),
      resource_type: resourceType,
    });
  } catch (error) {
    console.error(`Cloudinary delete error (${account}):`, error);
    return null;
  }
};

export { uploadOnCloudinary, deleteFromCloudinary };
