export async function readApiResponse(response) {
  const text = response.status === 204 ? '' : await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (response.status === 403)
        throw new Error(
          'Request blocked by the server security check. Refresh the page and try again.',
        );
      throw new Error(
        `The API returned an unexpected response (HTTP ${response.status}). Check that the backend is running and the API address is correct.`,
      );
    }
  }
  if (!response.ok)
    throw new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : data
          ? JSON.stringify(data)
          : `API request failed (HTTP ${response.status}).`,
    );
  return data;
}
