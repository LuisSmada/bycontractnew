import axios from "axios";

const axiosManager = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10000,
});

export default axiosManager;
