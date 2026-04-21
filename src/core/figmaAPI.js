const API_BASE = 'https://api.figma.com/v1';

export class FigmaAPI {
  constructor(pat) {
    if (!pat) throw new Error('Figma PAT is required');
    this.pat = pat;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'X-FIGMA-TOKEN': this.pat,
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        `Figma API error [${response.status}]: ${error.message || response.statusText}`
      );
    }

    return response.json();
  }

  async getFile(fileKey, options = {}) {
    const params = new URLSearchParams({
      depth: options.depth || '2',
      ...(options.ids && { ids: options.ids }),
    });

    return this.request(`/files/${fileKey}?${params.toString()}`);
  }

  async getVariables(fileKey) {
    return this.request(`/files/${fileKey}/variables/local`);
  }

  async getNodes(fileKey, ids) {
    return this.request(`/files/${fileKey}/nodes?ids=${ids}`);
  }

  async getTeamFiles(teamId) {
    return this.request(`/teams/${teamId}/files`);
  }

  async getTeamComponents(teamId, options = {}) {
    const params = new URLSearchParams({
      page_size: options.pageSize || '100',
      ...(options.after && { after: options.after }),
    });

    return this.request(`/teams/${teamId}/components?${params.toString()}`);
  }

  async getFileComponents(fileKey, options = {}) {
    const params = new URLSearchParams({
      page_size: options.pageSize || '100',
      ...(options.after && { after: options.after }),
    });

    return this.request(`/files/${fileKey}/components?${params.toString()}`);
  }

  async getComponent(key) {
    return this.request(`/components/${key}`);
  }

  async getComponentSet(key) {
    return this.request(`/component_sets/${key}`);
  }

  async getTeamComponentSets(teamId, options = {}) {
    const params = new URLSearchParams({
      page_size: options.pageSize || '100',
      ...(options.after && { after: options.after }),
    });

    return this.request(`/teams/${teamId}/component_sets?${params.toString()}`);
  }

  async getFileComponentSets(fileKey, options = {}) {
    const params = new URLSearchParams({
      page_size: options.pageSize || '100',
      ...(options.after && { after: options.after }),
    });

    return this.request(`/files/${fileKey}/component_sets?${params.toString()}`);
  }
}
