import QRCode from 'qrcode';
import { Booking } from '../types/parking';
import { formatDateTime } from './storage';

export async function generateBookingQrDataUrl(booking: Booking): Promise<string> {
  const payload: Record<string, unknown> = {
    app: 'ParkMate',
    bookingId: booking.id,
    location: booking.locationName,
    slot: booking.slotNumber,
    vehicleNumber: booking.vehicleNumber,
    user: booking.userName,
    role: booking.userRole,
    payment: booking.paymentStatus,
  };

  if (booking.userRole === 'Visitor' && booking.arrivalTime && booking.departureTime) {
    payload.arrival = booking.arrivalTime;
    payload.departure = booking.departureTime;
    payload.durationHours = booking.durationHours;
  }

  return QRCode.toDataURL(JSON.stringify(payload), {
    width: 320,
    margin: 2,
    color: {
      dark: '#0B1F3A',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export async function downloadOfflineTicketPng(booking: Booking): Promise<void> {
  const qrDataUrl = booking.qrDataUrl || (await generateBookingQrDataUrl(booking));

  const isVisitor = booking.userRole === 'Visitor';
  const rows: [string, string][] = [
    ['Location', booking.locationName],
    ['Vehicle No.', booking.vehicleNumber],
    ['Holder', `${booking.userName} (${booking.userRole})`],
  ];

  if (isVisitor && booking.arrivalTime && booking.departureTime) {
    rows.push(['Arrival', formatDateTime(booking.arrivalTime)]);
    rows.push(['Departure', formatDateTime(booking.departureTime)]);
    if (booking.durationHours) {
      rows.push([
        'Duration',
        `${booking.durationHours} hour${booking.durationHours > 1 ? 's' : ''}`,
      ]);
    }
  }

  rows.push([
    'Payment',
    booking.amountPaid > 0
      ? `${booking.paymentStatus} — ₹${booking.amountPaid}`
      : booking.paymentStatus,
  ]);
  rows.push(['Status', booking.status.toUpperCase()]);

  const detailsHeight = 56 + rows.length * 48;
  const width = 720;
  const height = 680 + detailsHeight + 60;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = '#0B1F3A';
  ctx.fillRect(0, 0, width, 160);

  // Mint accent bar
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, 152, width, 8);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('ParkMate', 44, 72);

  ctx.fillStyle = '#34D399';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('OFFLINE SMART PARKING TICKET', 44, 112);

  // Booking ID badge
  ctx.fillStyle = '#163A6B';
  ctx.fillRect(width - 250, 48, 206, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(booking.id, width - 234, 83);

  // White QR container
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(44, 196, width - 88, 456);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 196, width - 88, 456);

  // Draw QR Code
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  const qrSize = 270;
  ctx.drawImage(qrImg, (width - qrSize) / 2, 220, qrSize, qrSize);

  // Slot Number clearly BELOW the QR code
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASSIGNED PARKING SLOT', width / 2, 526);

  ctx.fillStyle = '#0B1F3A';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(booking.slotNumber, width / 2, 582);

  // Vehicle Number pill below slot number
  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(width / 2 - 150, 598, 300, 38);
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(width / 2 - 150, 598, 300, 38);
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(booking.vehicleNumber, width / 2, 624);

  // Ticket details card
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(44, 676, width - 88, detailsHeight);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 676, width - 88, detailsHeight);

  rows.forEach(([label, value], idx) => {
    const y = 724 + idx * 48;
    ctx.fillStyle = '#64748B';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(label, 72, y);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(value, 240, y);

    if (idx < rows.length - 1) {
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(72, y + 16);
      ctx.lineTo(width - 72, y + 16);
      ctx.stroke();
    }
  });

  ctx.fillStyle = '#64748B';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Show this pass at the campus parking gate. Accessible offline.',
    width / 2,
    height - 24
  );

  const link = document.createElement('a');
  link.download = `ParkMate-Ticket-${booking.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
