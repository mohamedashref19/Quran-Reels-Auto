const BUFFER_API = "https://api.buffer.com";

function hasBufferCredentials() {
  return Boolean(
    process.env.BUFFER_API_KEY && process.env.BUFFER_TIKTOK_CHANNEL_ID,
  );
}

async function publishToTikTok(videoUrl, caption) {
  if (!hasBufferCredentials()) {
    console.log(
      "⏭️ [TikTok/Buffer] تم تخطي النشر (BUFFER_API_KEY أو BUFFER_TIKTOK_CHANNEL_ID غير مضافين).",
    );
    return { skipped: true };
  }

  if (!videoUrl || !/^https?:\/\//i.test(videoUrl)) {
    throw new Error(`رابط الفيديو غير صالح: ${videoUrl}`);
  }

  const apiKey = process.env.BUFFER_API_KEY.trim();
  const channelId = process.env.BUFFER_TIKTOK_CHANNEL_ID.trim();

  const query = `
    mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess {
          post {
            id
            status
          }
        }
        ... on MutationError {
          message
        }
      }
    }
  `;

  const variables = {
    input: {
      channelId,
      text: (caption || "").slice(0, 2200),
      schedulingType: "automatic",
      mode: "shareNow",
      assets: {
        videos: [{ url: videoUrl }],
      },
    },
  };

  console.log(
    "🚀 [TikTok/Buffer] جاري إرسال الفيديو إلى Buffer للنشر الفوري...",
  );

  const res = await fetch(BUFFER_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.errors) {
    throw new Error(
      `Buffer API HTTP/GraphQL error (${res.status}): ${JSON.stringify(data)}`,
    );
  }

  const result = data?.data?.createPost;
  if (!result || !result.post) {
    throw new Error(
      `Buffer createPost failed: ${result?.message || JSON.stringify(data)}`,
    );
  }

  console.log(
    `✅ [TikTok/Buffer] تم الإرسال بنجاح! Post ID: ${result.post.id} | Status: ${result.post.status}`,
  );
  return result.post;
}

module.exports = { publishToTikTok };
