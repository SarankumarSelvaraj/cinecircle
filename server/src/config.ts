import dotenv from "dotenv";
import Joi from "joi";
import path from "node:path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const schema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  PORT: Joi.number().port().default(5000),
  MONGODB_URI: Joi.string()
    .uri({ scheme: ["mongodb", "mongodb+srv"] })
    .required(),
  CLIENT_ORIGINS: Joi.string().default("http://localhost:5173"),
  ACCESS_TOKEN_SECRET: Joi.string().min(32).required(),
  REFRESH_TOKEN_SECRET: Joi.string().min(32).required(),
  TMDB_API_KEY: Joi.string().allow("").default(""),
  TMDB_BASE_URL: Joi.string().uri().default("https://api.themoviedb.org/3"),
}).unknown(true);

const { value, error } = schema.validate(process.env, {
  abortEarly: false,
  convert: true,
});
if (error) {
  throw new Error(
    `Environment configuration is invalid: ${error.message}. Create server/.env from server/.env.example and set the required values before starting the API.`,
  );
}

export const config = {
  env: value.NODE_ENV as string,
  port: value.PORT as number,
  mongoUri: value.MONGODB_URI as string,
  clientOrigins: (value.CLIENT_ORIGINS as string)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  accessTokenSecret: value.ACCESS_TOKEN_SECRET as string,
  refreshTokenSecret: value.REFRESH_TOKEN_SECRET as string,
  tmdbApiKey: value.TMDB_API_KEY as string,
  tmdbBaseUrl: value.TMDB_BASE_URL as string,
};
