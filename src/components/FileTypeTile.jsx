import { FileText, Image as ImageIcon } from 'lucide-react';
import { fileExtensionLabel, fileKind } from '../utils/format';

const SIZES = { sm: 16, md: 20, lg: 26 };

/** Square file-type tile: red-ish for PDF, blue-ish for images. */
export default function FileTypeTile({ fileType, fileName = '', size = 'md', className = '' }) {
  const kind = fileKind(fileType, fileName);
  const Icon = kind === 'pdf' ? FileText : ImageIcon;
  const label = fileExtensionLabel(fileName, kind === 'pdf' ? 'PDF' : 'IMG');
  const iconSize = SIZES[size] || SIZES.md;

  return (
    <span
      className={`file-tile file-tile--${kind} file-tile--${size} ${className}`.trim()}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={1.9} />
      <span className="file-tile__ext">{label}</span>
    </span>
  );
}
