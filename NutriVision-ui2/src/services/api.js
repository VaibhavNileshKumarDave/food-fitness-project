import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const client = axios.create({ baseURL: API_BASE });

// All endpoints are under /api/product (see backend-bridge/routes/product.ts)
export const analyzeByBarcode = (barcode) =>
  client.post("/api/product/scan", { barcode }).then((r) => r.data);

export const analyzeBySearch = (query) =>
  client.post("/api/product/search", { query }).then((r) => r.data);

export const addManualProduct = (payload) =>
  client.post("/api/product/manual", payload).then((r) => r.data);

export const getProduct = (id) =>
  client.get(`/api/product/${id}`).then((r) => r.data);

export const updateProduct = (id, payload) =>
  client.patch(`/api/product/${id}`, payload).then((r) => r.data);

export const teachIngredient = (payload) =>
  client.post("/api/add-ingredient", payload).then((r) => r.data);

export const classifyIngredients = (names) =>
  client.post("/api/classify-ingredient", { names }).then((r) => r.data);

export const reanalyzeProduct = (id) =>
  client.post(`/api/product/${id}/reanalyze`).then((r) => r.data);

export const getRecommendations = (id) =>
  client.post(`/api/product/${id}/recommend`).then((r) => r.data);

export const getRecent = () =>
  client.get("/api/product/recent").then((r) => r.data);

export const getTop = () =>
  client.get("/api/product/top").then((r) => r.data);

export const getGuestRecommendations = (profile) =>
  client.post("/api/product/recommendations", profile).then((r) => r.data);

/** Read a File/Blob and resolve to a base64 data URL (for OCR upload). */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Compress image to max dimension and return base64 (avoids ML OOM on large photos). */
export function compressImage(file, maxDim = 800) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export default client;
