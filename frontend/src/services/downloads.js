import axios from 'axios';

const API_URL = 'http://localhost:8000/api/v1';

export const getLatestVersion = () => {
    return axios.get(`${API_URL}/downloads/agent/latest`);
};

export const getPlatforms = () => {
    return axios.get(`${API_URL}/downloads/agent/platforms`);
};

export const getDownloadUrl = (version, platform) => {
    return `${API_URL}/downloads/agent/${version}/${platform}`;
};
