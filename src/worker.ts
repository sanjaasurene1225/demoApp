interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...corsHeaders,
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Serve React application for non-API requests.
    if (url.pathname !== "/api/upload") {
      return env.ASSETS.fetch(request);
    }

    // Handle CORS preflight requests.
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    // Simulate upload failure.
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

      return json(
        {
          error: "Unable to process upload",
        },
        500,
      );
    }
  },
};
