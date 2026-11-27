import { request as pwRequest } from '@playwright/test';

const API_BASE = 'https://localhost:44311';

export async function createAuthedApi() {
  const unauthed = await pwRequest.newContext({
    baseURL: API_BASE,
    ignoreHTTPSErrors: true,
  });

  const authRes = await unauthed.post('/api/TokenAuth/Authenticate', {
    data: {
      userNameOrEmailAddress: 'admin',
      password: '123qwe',
      rememberClient: false,
    },
  });
  const authJson = await authRes.json();
  const token = authJson.result.accessToken as string;
  await unauthed.dispose();

  return pwRequest.newContext({
    baseURL: API_BASE,
    ignoreHTTPSErrors: true,
    extraHTTPHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}
