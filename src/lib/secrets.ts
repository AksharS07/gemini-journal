import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

const client = new SecretManagerServiceClient();

export async function getGeminiApiKey(): Promise<string> {
  // For local development or before Google Cloud is set up, fallback to standard .env
  if (process.env.GEMINI_API_KEY) {
    return process.env.GEMINI_API_KEY;
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("Project ID is not defined");
  }
  
  const secretName = `projects/${projectId}/secrets/GEMINI_API_KEY/versions/latest`;
  
  try {
    const [version] = await client.accessSecretVersion({
      name: secretName,
    });
    
    const payload = version.payload?.data?.toString();
    if (!payload) {
      throw new Error("Secret payload is empty");
    }
    
    return payload;
  } catch (error) {
    console.error(`Failed to fetch secret from Google Cloud Secret Manager. 
Ensure you have created the secret 'GEMINI_API_KEY' in GCP and granted the service account 'Secret Manager Secret Accessor' role.`);
    throw error;
  }
}
