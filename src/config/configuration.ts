export interface AppConfig {
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  siteUrl: string;
  corsOrigin: string | string[];
  database: {
    uri: string;
    dbName: string;
  };
  jwt: {
    secret: string;
    refreshSecret: string;
    accessTokenTtl: string;
    refreshTokenTtl: string;
    expiresIn: string;
  };
  admin: {
    email: string;
    password?: string;
  };
  mail: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
    receiver: string;
  };
  swagger: {
    enabled: boolean;
    path: string;
  };
}

export default (): AppConfig => {
  const corsRaw =
    process.env.ALLOWED_ORIGINS ||
    process.env.CORS_ORIGIN ||
    process.env.FRONTEND_URL ||
    '*';

  let corsOrigin: string | string[] = '*';

  if (corsRaw.trim() !== '*') {
    corsOrigin = corsRaw
      .split(',')
      .map((origin) => origin.trim().replace(/\/$/, '')) // trim whitespace and trailing slash
      .filter((origin) => origin.length > 0);
  }

  const dbName =
    process.env.DB_NAME || process.env.MONGO_DB || 'Cashobhit_db';

  const siteUrl = (
    process.env.SITE_URL ||
    process.env.PRODUCTION_URL ||
    'https://cashobhitjain.com'
  )
    .trim()
    .replace(/\/$/, '');

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '6002', 10),
    apiPrefix: process.env.API_PREFIX || 'api/v1',
    siteUrl,
    corsOrigin,
    database: {
      uri:
        process.env.MONGODB_URI ||
        process.env.MONGO_URI ||
        'mongodb://localhost:27017/Cashobhit_db',
      dbName,
    },
    jwt: {
      secret: process.env.JWT_SECRET || 'defaultSecretKey',
      refreshSecret: process.env.JWT_REFRESH_SECRET || 'defaultRefreshSecretKey',
      accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '365d',
      refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || '365d',
      expiresIn: process.env.JWT_EXPIRES_IN || '365d',
    },
    admin: {
      email: process.env.ADMIN_EMAIL || 'office@cashobhitjain.com',
      password: process.env.ADMIN_PASSWORD,
    },
    mail: {
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT || '587', 10),
      secure: process.env.EMAIL_SECURE === 'true',
      user: process.env.EMAIL_USER || '',
      pass: process.env.EMAIL_PASS || '',
      from: process.env.MAIL_FROM || process.env.EMAIL_USER || '',
      receiver:
        process.env.CONTACT_RECEIVER_EMAIL || 'office@cashobhitjain.com',
    },
    swagger: {
      enabled: process.env.SWAGGER_ENABLED !== 'false',
      path: process.env.SWAGGER_PATH || 'api/docs',
    },
  };
};
