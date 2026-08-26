import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

axiosClient.interceptors.response.use(
  (response) => {
    if (response.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export const http = {
  get: <T>(url: string, config = {}) => {
    return axiosClient.get<T>(url, config).then((response) => response.data);
  },
  post: <T, D = unknown>(url: string, data?: D, config = {}) => {
    return axiosClient
      .post<T>(url, data, config)
      .then((response) => response.data);
  },
  put: <T, D = unknown>(url: string, data?: D, config = {}) => {
    return axiosClient
      .put<T>(url, data, config)
      .then((response) => response.data);
  },
  delete: <T>(url: string, config = {}) => {
    return axiosClient.delete<T>(url, config).then((response) => response.data);
  },
};

export default axiosClient;
