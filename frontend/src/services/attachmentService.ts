import AppConsts from '@/lib/appconst';
import http from './httpService';

export interface DocumentAttachmentDto {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  fieldKey?: string;
  creationTime: string;
}

export const attachmentService = {
  async upload(file: File, fieldKey?: string): Promise<DocumentAttachmentDto> {
    const formData = new FormData();
    formData.append('file', file);
    if (fieldKey) {
      formData.append('fieldKey', fieldKey);
    }

    const res = await http.post('/api/Attachment/Upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.result;
  },

  getDownloadUrl(id: string): string {
    const baseUrl = AppConsts.remoteServiceBaseUrl.replace(/\/+$/, '');
    return `${baseUrl}/api/Attachment/Download?id=${id}`;
  },

  async delete(id: string): Promise<void> {
    await http.delete('/api/Attachment/Delete', { params: { id } });
  },
};
