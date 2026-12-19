const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const {
  SecretsManagerClient,
  GetSecretValueCommand,
} = require("@aws-sdk/client-secrets-manager");

const region = process.env.AWS_REGION || "us-east-1";
const s3 = new S3Client({ region });
const secrets = new SecretsManagerClient({ region });

async function getPresignedUrl(key) {
  const bucket = process.env.FILES_BUCKET;
  if (!bucket) throw new Error("FILES_BUCKET is not configured");
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(s3, command, { expiresIn: 300 });
}

async function loadAppSecret() {
  const secretId = process.env.APP_SECRET_ID;
  if (!secretId) return null;
  const result = await secrets.send(
    new GetSecretValueCommand({ SecretId: secretId })
  );
  return result.SecretString ? JSON.parse(result.SecretString) : null;
}

module.exports = { getPresignedUrl, loadAppSecret };
