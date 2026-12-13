import axios from "axios";
import { getStoredToken } from "../store/authStore";

// In production (Vercel) VITE_API_URL may not be set. Never fall back to
// localhost there — that bakes "http://localhost:3000" into the bundle and
// every request fails for real visitors.
const PRODUCTION_API_URL = "https://food-fitness-project.onrender.com";

const hostname = typeof window !== "undefined" ? window.location.hostname : "";
const isLocalHost =
  !hostname ||
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "[::1]" ||
  hostname.endsWith(".local");

// Ignore a VITE_API_URL that points at localhost when the page is served from
// a real domain (e.g. a stale env var from an earlier Vercel deploy).
const envUrl = import.meta.env.VITE_API_URL;
const configuredUrl =
  envUrl && !(isLocalHost === false && /localhost|127\.0\.0\.1/.test(envUrl))
    ? envUrl
    : null;

const API_BASE = (
  configuredUrl ||
  (isLocalHost ? "http://localhost:3000" : PRODUCTION_API_URL)
).replace(/\/+$/, "");

const client = axios.create({ baseURL: API_BASE });

// Attach JWT when logged in
client.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Products (public reads; writes need login — enforced server-side) ──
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

export const deleteProduct = (id) =>
  client.delete(`/api/product/${id}`).then((r) => r.data);

export const teachIngredient = (payload) =>
  client.post("/api/add-ingredient", payload).then((r) => r.data);

export const classifyIngredients = (names) =>
  client.post("/api/classify-ingredient", { names }).then((r) => r.data);

export const reanalyzeProduct = (id) =>
  client.post(`/api/product/${id}/reanalyze`).then((r) => r.data);

export const getRecommendations = (id) =>
  client.post(`/api/product/${id}/recommend`).then((r) => r.data);

export const getAllProducts = (params) =>
  client.get("/api/product/all", { params }).then((r) => r.data);

export const getRecent = () =>
  client.get("/api/product/recent").then((r) => r.data);

export const autocompleteProducts = (query) =>
  client.get("/api/product/autocomplete", { params: { q: query } }).then((r) => r.data);

export const getMyProducts = () =>
  client.get("/api/product/mine").then((r) => r.data);

export const getTop = () =>
  client.get("/api/product/top").then((r) => r.data);

export const getGuestRecommendations = (profile) =>
  client.post("/api/product/recommendations", profile).then((r) => r.data);

// ── Auth ──
export const register = (payload) =>
  client.post("/api/auth/register", payload).then((r) => r.data);

export const login = (payload) =>
  client.post("/api/auth/login", payload).then((r) => r.data);

export const fetchMe = () =>
  client.get("/api/auth/me").then((r) => r.data);

export const updateMyProfile = (payload) =>
  client.patch("/api/auth/me", payload).then((r) => r.data);

// ── Update requests (review queue) ──
export const proposeUpdate = (payload) =>
  client.post("/api/updates", payload).then((r) => r.data);

export const getMyRequests = () =>
  client.get("/api/updates/mine").then((r) => r.data);

export const getPendingRequests = () =>
  client.get("/api/updates/pending").then((r) => r.data);

export const getAllRequests = (status) =>
  client.get("/api/updates", { params: status ? { status } : {} }).then((r) => r.data);

export const reviewRequest = (id, payload) =>
  client.patch(`/api/updates/${id}/review`, payload).then((r) => r.data);

// ── Complaints / tickets ──
export const raiseComplaint = (payload) =>
  client.post("/api/complaints", payload).then((r) => r.data);

export const getMyComplaints = () =>
  client.get("/api/complaints/mine").then((r) => r.data);

export const getAllComplaints = (params) =>
  client.get("/api/complaints", { params }).then((r) => r.data);

export const getComplaintStats = (params) =>
  client.get("/api/complaints/stats", { params }).then((r) => r.data);

export const handleComplaint = (id, payload) =>
  client.patch(`/api/complaints/${id}`, payload).then((r) => r.data);

// ── Users (admin) ──
export const getUsers = (params) =>
  client.get("/api/users", { params }).then((r) => r.data);

export const getUserDetail = (id) =>
  client.get(`/api/users/${id}`).then((r) => r.data);

export const setUserRole = (id, role) =>
  client.patch(`/api/users/${id}/role`, { role }).then((r) => r.data);

export const setUserStatus = (id, isActive) =>
  client.patch(`/api/users/${id}/status`, { isActive }).then((r) => r.data);

// ── Supervisor applications (public apply, admin review) ──
export const applySupervisor = (payload) =>
  client.post("/api/supervisor-requests", payload).then((r) => r.data);

export const getSupervisorRequests = (status) =>
  client.get("/api/supervisor-requests", { params: status ? { status } : {} }).then((r) => r.data);

export const reviewSupervisorRequest = (id, payload) =>
  client.patch(`/api/supervisor-requests/${id}/review`, payload).then((r) => r.data);

// ── Analytics ──
export const getSupervisorAnalytics = () =>
  client.get("/api/analytics/supervisor").then((r) => r.data);

export const getAdminAnalytics = () =>
  client.get("/api/analytics/admin").then((r) => r.data);

// ── Ingredients (supervisor+) ──
export const getIngredients = (params) =>
  client.get("/api/ingredients", { params }).then((r) => r.data);

export const getIngredientStats = () =>
  client.get("/api/ingredients/stats").then((r) => r.data);

export const addIngredient = (payload) =>
  client.post("/api/ingredients", payload).then((r) => r.data);

export const updateIngredient = (name, payload) =>
  client.patch(`/api/ingredients/${encodeURIComponent(name)}`, payload).then((r) => r.data);

export const deleteIngredient = (name) =>
  client.delete(`/api/ingredients/${encodeURIComponent(name)}`).then((r) => r.data);

export const reviewIngredient = (name, payload) =>
  client.patch(`/api/ingredients/${encodeURIComponent(name)}/review`, payload).then((r) => r.data);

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

// ── Workout recommendations ──
// Called through the bridge (:3000) like every other ML call — the ML
// Flask service (:5001) has no CORS headers, so direct browser calls
// fail with "NetworkError when attempting to fetch resource."
export const getWorkoutRecommendation = (payload) =>
  client.post("/api/workout-recommendation", payload).then((r) => r.data);

export default client;
