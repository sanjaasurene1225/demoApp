interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Serve the React app for all non-API requests.
    if (url.pathname !== "/api/upload") {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    // Test a failed upload using /api/upload?mode=fail
    if (url.searchParams.get("mode") === "fail") {
      return json({ error: "Simulated upload failure" }, 503);
    }

    try {
      const formData = await request.formData();
      const image = formData.get("image");
      const metadata = formData.get("metadata");

      if (!(image instanceof Blob)) {
        return json({ error: "Missing image file" }, 400);
      }

      return json({
        success: true,
        message: "Image received successfully",
        filename: image instanceof File ? image.name : "image",
        size: image.size,
        contentType: image.type,
        metadata,
        uploadedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Upload error:", error);
      return json({ error: "Unable to process upload" }, 500);
    }
  },
};
