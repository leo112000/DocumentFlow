const AppConsts = {
  userManagement: {
    defaultAdminUserName: 'admin',
  },
  localization: {
    defaultLocalizationSourceName: 'DocumentFlow',
  },
  authorization: {
    encryptedAuthTokenName: 'enc_auth_token',
  },
  appBaseUrl: import.meta.env.VITE_APP_BASE_URL || 'http://localhost:3000',
  remoteServiceBaseUrl: import.meta.env.VITE_REMOTE_SERVICE_BASE_URL || 'https://localhost:44311/',
};

export default AppConsts;
