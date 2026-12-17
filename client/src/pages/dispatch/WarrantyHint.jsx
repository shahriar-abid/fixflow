import { useEffect, useState } from 'react';

import { getAsset } from '../../api/assets';
import { formatDate } from '../../lib/format';

// shown before a vendor is picked, when the broken asset is still under warranty
export default function WarrantyHint({ assetId }) {
  const [asset, setAsset] = useState(null);

  // only a hint: if it cannot load, the page works without it
  useEffect(() => {
    getAsset(assetId)
      .then((res) => setAsset(res.data))
      .catch(() => setAsset(null));
  }, [assetId]);

  if (!asset || asset.warrantyStatus === 'None' || asset.warrantyStatus === 'Expired') return null;

  return (
    <div className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
      <p className="font-semibold">{asset.name} is under warranty until {formatDate(asset.warrantyEnd)}.</p>
      <p>{asset.supplier ? `Ask the supplier first: ${asset.supplier.name}${asset.supplier.phone ? ` (${asset.supplier.phone})` : ''}.` : 'No supplier is saved for it.'}</p>
    </div>
  );
}
