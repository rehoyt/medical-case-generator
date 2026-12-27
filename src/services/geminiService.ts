import { PatientCase, CaseInput } from "../types";

export const generatePatientCase = async (input: CaseInput): Promise<PatientCase> => {
  console.log(`[GeminiService] Requesting case generation for: ${input.disease}`);

  const response = await fetch('/api/generate-case', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await response.text();
    if (text.includes('<!doctype') || text.includes('<html')) {
      throw new Error(
        'Server returned HTML instead of JSON. You are likely accessing an outdated deployment URL that does not have the backend API active. Please use the current AI Studio URL.'
      );
    }
    throw new Error(`Unexpected server response format: ${contentType || 'non-JSON'}`);
  }

  if (!response.ok) {
    let errorMessage = `Failed to generate case (${response.status})`;
    try {
      const errorData = await response.json();
      if (errorData.error) {
        errorMessage = errorData.error;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(errorMessage);
  }

  const data: PatientCase = await response.json();
  return data;
};
