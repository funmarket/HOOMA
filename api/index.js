import { loadApiConfig } from "@hooma/config";
import { createApp } from "../apps/api/dist/bootstrap/app.js";
import { createContainer } from "../apps/api/dist/bootstrap/container.js";

let app;

export default function handler(request, response) {
  const url = new URL(request.url, "http://localhost");
  const paths = url.searchParams.getAll("__hooma_path");
  if (paths.length > 0) {
    const [path] = paths;
    if (paths.length !== 1 || !/^\/(?:api\/|health(?:\/|$))/.test(path) || /[?#\\]/.test(path)) {
      response.statusCode = 400;
      response.end("Invalid API path");
      return;
    }
    url.searchParams.delete("__hooma_path");
    request.url = `${path}${url.search}`;
  }

  if (!app) {
    const config = loadApiConfig(process.env);
    app = createApp(config, createContainer(config));
  }
  return app(request, response);
}
