import axios from "axios";

const API_URL = "http://localhost:8000/api/v1";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const login = async (username, password) => {
  const formData = new FormData();
  formData.append("username", username);
  formData.append("password", password);
  localStorage.setItem("token", "dhuifhid");
  //   const response = await api.post("/auth/token", formData);
  //   if (response.data.access_token) {
  //     localStorage.setItem("token", response.data.access_token);
  //   }
  return {
    username,
    password,
  };
};

export const register = (email, password) => {
  return api.post("/auth/register", { email, password });
};

export const getAgents = () => {
  return api.get("/agents/");
};

export const getTransfers = () => {
  return api.get("/transfers/");
};

export const createTransfer = (data) => {
  return api.post("/transfers/", data);
};

export const getDatabases = (agentId) => {
  return api.get(`/agents/${agentId}/databases`);
};

export const getTables = (agentId, dbName) => {
  return api.get(`/agents/${agentId}/databases/${dbName}/tables`);
};

export const validateConnection = (agentId, type, config) => {
  return api.post("/agents/validate-connection", {
    agent_id: agentId,
    type,
    config,
  });
};

export const getDatabasesDynamic = (agentId, type, config) => {
  return api.post("/agents/databases-dynamic", {
    agent_id: agentId,
    type,
    config,
  });
};

export const getTablesDynamic = (agentId, type, config, dbName) => {
  return api.post("/agents/tables-dynamic", {
    agent_id: agentId,
    type,
    config,
    db_name: dbName,
  });
};

export default api;
