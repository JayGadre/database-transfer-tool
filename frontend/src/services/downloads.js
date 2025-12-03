import axios from "axios";

const API_URL = "http://localhost:8000/api/v1";

export const getLatestVersion = () => {
  return axios.get(`${API_URL}/downloads/agent/latest`);
};

export const getDownloadUrl = () => {
  return `${API_URL}/downloads/agent/file/agent-windows-amd64.exe`;
};
