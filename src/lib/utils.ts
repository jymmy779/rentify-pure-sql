/**
 * Tối ưu hóa hình ảnh thông qua dịch vụ weserv (wsrv.nl)
 * Giúp nén ảnh, chuyển sang định dạng WebP và resize theo yêu cầu.
 */
export const getOptimizedImageUrl = (url: string, width: number = 1200) => {
  if (!url) return '';

  // 1. Nếu là ảnh blob (đang chọn từ máy) thì hiện trực tiếp
  if (url.startsWith('blob:')) return url;

  // 2. Nếu là ảnh Cloudinary, dùng luôn native optimization của nó (Cực nhanh)
  if (url.includes('cloudinary.com')) {
    // Inject: w_WIDTH,q_auto,f_auto
    return url.replace('/upload/', `/upload/w_${width},q_auto,f_auto,c_scale/`);
  }

  // 3. Xử lý link cục bộ (từ bản cũ)
  let absoluteUrl = url;
  if (url.startsWith('/')) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    absoluteUrl = `${baseUrl}${url}`;
  }

  // 4. Các nguồn khác dùng weserv làm fallback
  const cleanUrl = absoluteUrl.replace(/^https?:\/\//, '');
  return `https://wsrv.nl/?url=${cleanUrl}&w=${width}&output=webp&q=85&il`;
};

/**
 * Định dạng ngày sang YYYY-MM-DD
 */
export const formatDateToYYYYMMDD = (dateStr: string | Date) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return String(dateStr);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};
