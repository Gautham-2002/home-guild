# KaamWala — Engineer Briefing: PE2
## Role: Payments Engineer + Chat + Media + Ongoing Infrastructure
**Timeline:** 16 Weeks | **Stack:** NestJS, TypeScript, Razorpay, Socket.IO, BullMQ, AWS
**Prepared by:** Founder / CTO | **Date:** June 2026

---

> **Your role in one sentence:**
> You own everything that moves money, everything that moves messages, and everything that moves files — and you keep the infrastructure running while PE1 and PE3 build on top of it.

---

## Documents You Must Read First (in this order)

| Document | Why |
|---|---|
| `KaamWala_Doc1_MVP_Architecture.md` | Your primary reference — especially Sections 11, 12, 13 (Payments, Chat, Notifications) |
| `KaamWala_FullScope_PRD_v2.md` | Sections 4.7 (Payments full scope) and 11 (Chat) for product context |
| `KaamWala_Master_Dev_Plan.md` | Understand all dependencies and interfaces you share with PE1 |
| Razorpay Route Docs | https://razorpay.com/docs/route/ — read entirely before Week 3 |
| Razorpay Webhook Docs | https://razorpay.com/docs/webhooks/ — understand all payment events |

---

## Your Ownership Map

```
┌──────────────────────────────────────────────────────────┐
│  WEEKS 1-2: PREPARATION                                   │
│  ├── Environment setup                                    │
│  ├── Razorpay account application (Day 1 — urgent)       │
│  ├── Razorpay SDK prototype (throwaway)                   │
│  └── Read all documentation                              │
├──────────────────────────────────────────────────────────┤
│  WEEKS 3-10: YOUR DOMAIN                                  │
│  ├── Payout accounts (UPI + bank, penny drop verify)      │
│  ├── Media module (S3 presigned URLs, photo resize)       │
│  ├── Razorpay order creation                              │
│  ├── Webhook receiver (HMAC verified, idempotent)         │
│  ├── Escrow logic                                         │
│  ├── Payout processor (BullMQ + Razorpay Route)           │
│  ├── Refund flow                                          │
│  ├── Dispute creation endpoint                            │
│  ├── Chat (Socket.IO gateway + message persistence)       │
│  └── Notifications wiring (payment events)               │
├──────────────────────────────────────────────────────────┤
│  WEEKS 11-14: HARDENING                                   │
│  ├── Payment reconciliation script                        │
│  ├── Dead-letter queue handling                           │
│  ├── Security audit (payment surface)                     │
│  └── Ongoing infrastructure maintenance                  │
└──────────────────────────────────────────────────────────┘
```

**What you do NOT own:**
- Jobs, bids, matching, reviews → PE1
- React Native apps → PE3
- Auth module → PE1 (built in foundation)
- Admin panel UI → PE1

---

## Your Single Most Important Action: Day 1

**Apply for Razorpay Business Account on Day 1. Not Day 3. Day 1.**

The Razorpay account approval requires:
- Company registration (Private Limited or LLP — confirm with CTO)
- GST number (or pending application)
- Bank account in the company name
- Director's KYC (Aadhaar + PAN)

This process takes **3-7 business days** even when everything goes smoothly. If you start on Day 1 of Week 1, you have the account by mid-Week 2, you test with live credentials in Week 3. If you start on Week 3, you block the entire payment module.

During the approval process, you will work with Razorpay test credentials (`rzp_test_*`). That's fine — the full API is available in test mode.

**Also apply for Razorpay Route** separately — it requires additional documentation for marketplace payouts. Apply for both on Day 1.

---

## Weeks 1-2: Preparation

### Environment Setup

```bash
# Clone repo after PE1 sets it up (Day 2-3)
git clone git@github.com:kaamwala/kaamwala.git
cd kaamwala
pnpm install

# Set up local services via Docker
docker compose up -d  # Runs local PostgreSQL + Redis

# Verify database connection
pnpm --filter api migration:run

# Verify Redis
redis-cli ping  # Should return PONG
```

### Razorpay SDK Prototype (Week 1, throwaway)

Before writing a single line of production code, prototype the Razorpay flow in a standalone script to understand the SDK:

```typescript
// scratch/razorpay-test.ts — DELETE AFTER LEARNING, DO NOT COMMIT
import Razorpay from 'razorpay';

const rzp = new Razorpay({
  key_id: 'rzp_test_YOUR_KEY',
  key_secret: 'YOUR_SECRET',
});

async function testOrderFlow() {
  // 1. Create order
  const order = await rzp.orders.create({
    amount: 100000,  // ₹1000 in paise
    currency: 'INR',
    receipt: 'test_001',
  });
  console.log('Order created:', order.id);

  // 2. Simulate webhook (use Razorpay webhook simulator in dashboard)
  // 3. Verify HMAC manually
  const crypto = require('crypto');
  const body = JSON.stringify({ /* webhook payload */ });
  const hmac = crypto.createHmac('sha256', 'YOUR_WEBHOOK_SECRET')
    .update(body).digest('hex');
  console.log('Expected HMAC:', hmac);
}

async function testRouteFlow() {
  // Create fund account for a worker
  const fundAccount = await rzp.fundAccount.create({
    contact_id: 'cont_test_123',  // Create contact first
    account_type: 'vpa',
    vpa: { address: 'worker@upi' },
  });
  console.log('Fund account:', fundAccount.id);

  // Transfer to fund account
  const transfer = await rzp.transfers.create({
    account: fundAccount.id,
    amount: 85000,  // ₹850 in paise
    currency: 'INR',
  });
  console.log('Transfer:', transfer.id);
}
```

Run this prototype until you fully understand: order creation, webhook events, HMAC verification, fund account creation, and Route transfers. Do not proceed to production code until you are confident in all five.

### Socket.IO Study (Week 2)

Read the NestJS WebSocket Gateway documentation in full. Specifically understand:
- How `@WebSocketGateway()` integrates with NestJS DI
- How authentication works at the handshake level (not per-message)
- How `socket.join()` / `socket.to().emit()` works for rooms
- How Socket.IO adapter works with Redis (for future horizontal scaling)

Build a minimal throwaway chat prototype (two browser tabs, one server) to prove you understand the concepts before Week 6.

---

## Phase 2: Core Build (Weeks 3–10)

### The Interface Contract With PE1 (Establish by End of Week 4)

PE1 calls your service. You implement the interface. This must be agreed before either of you touches the job acceptance flow:

```typescript
// This interface is defined in packages/shared-types/src/service-interfaces.ts
// PE1 defines it — you implement it exactly as specified

export interface IPaymentsService {
  initiateJobPayment(params: {
    jobId: string;
    workerId: string;
    customerId: string;
    amount: number;  // rupees, not paise
  }): Promise<{
    razorpay_order_id: string;
    razorpay_key_id: string;
    amount: number;
  }>;

  queuePayout(paymentId: string): Promise<void>;

  refundPayment(params: {
    paymentId: string;
    amount: number;
    reason: string;
  }): Promise<void>;
}
```

Register your service with NestJS's injection token so PE1's module can inject it without importing your module directly:

```typescript
// modules/payments/payments.module.ts
@Module({
  providers: [
    PaymentsService,
    {
      provide: 'PAYMENTS_SERVICE',  // Token PE1 uses to inject
      useClass: PaymentsService,
    },
  ],
  exports: ['PAYMENTS_SERVICE'],
})
export class PaymentsModule {}
```

---

### Week 3: Payout Accounts + Media Module

#### Payout Accounts

Workers need to register a payout destination before they can receive money. This must work before the payout processor does.

```typescript
// modules/payments/payout-accounts.service.ts

@Injectable()
export class PayoutAccountsService {

  async addUpiAccount(workerId: string, upiId: string): Promise<WorkerPayoutAccount> {
    // 1. Validate UPI ID format
    if (!this.isValidUpiId(upiId)) {
      throw new BadRequestException('Invalid UPI ID format');
    }

    // 2. Create Razorpay contact (required before fund account)
    const worker = await this.workerRepo.findOneOrFail({
      where: { id: workerId },
      relations: ['user'],
    });

    const contact = await this.razorpay.contacts.create({
      name: worker.user.name,
      contact: worker.user.phone.replace('+91', ''), // Remove country code
      type: 'vendor',
      reference_id: workerId,
    });

    // 3. Create fund account linked to contact
    const fundAccount = await this.razorpay.fundAccount.create({
      contact_id: contact.id,
      account_type: 'vpa',
      vpa: { address: upiId },
    });

    // 4. Penny drop verification (₹1 transfer to verify the UPI is active)
    const pennyDrop = await this.razorpay.fundAccount.validate({
      account_number: process.env.RAZORPAY_ACCOUNT_NUMBER,
      fund_account: { id: fundAccount.id },
      amount: 100,  // ₹1 in paise
      currency: 'INR',
      notes: { purpose: 'penny_drop_verification' },
    });

    if (pennyDrop.results?.registered_name) {
      // UPI verified — save to database
      return this.payoutAccountRepo.save({
        worker_id: workerId,
        account_type: 'upi',
        upi_id: upiId,
        razorpay_fund_account_id: fundAccount.id,
        verified_at: new Date(),
        is_primary: true,
      });
    } else {
      throw new BadRequestException('UPI ID could not be verified. Please check and try again.');
    }
  }

  async addBankAccount(workerId: string, dto: AddBankAccountDto) {
    // Encrypt sensitive fields before storing
    const encryptedAccountNo = this.encryptionService.encrypt(dto.account_number);

    // Same pattern: create contact → create fund account → penny drop
    // ... implementation
  }

  private isValidUpiId(upi: string): boolean {
    // Format: handle@provider (e.g., name@okaxis, phone@paytm, phone@ybl)
    return /^[a-zA-Z0-9._-]+@[a-zA-Z]{3,}$/.test(upi);
  }
}
```

**Encryption service for bank details:**

```typescript
// common/utils/encryption.service.ts
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

@Injectable()
export class EncryptionService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly key: Buffer;

  constructor() {
    // Key loaded from AWS Secrets Manager at startup (32 bytes hex → 32 byte Buffer)
    this.key = Buffer.from(process.env.AES_ENCRYPTION_KEY, 'hex');
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(12); // 96-bit IV for GCM
    const cipher = createCipheriv(this.algorithm, this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    // Store IV + authTag + ciphertext as base64
    return Buffer.concat([iv, authTag, encrypted]).toString('base64');
  }

  decrypt(ciphertext: string): string {
    const data = Buffer.from(ciphertext, 'base64');
    const iv = data.subarray(0, 12);
    const authTag = data.subarray(12, 28);
    const encrypted = data.subarray(28);
    const decipher = createDecipheriv(this.algorithm, this.key, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }
}
```

#### Media Module (S3 Presigned URLs)

This is used by portfolio photos, job photos, review photos, and KYC documents. Build it once, used everywhere.

```typescript
// modules/media/media.service.ts
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class MediaService {
  private s3 = new S3Client({ region: 'ap-south-1' });
  private bucket = process.env.S3_MEDIA_BUCKET;

  async generatePresignedUploadUrl(params: {
    fileType: 'portfolio_photo' | 'job_photo' | 'review_photo' | 'kyc_doc';
    contentType: string;
    userId: string;
  }): Promise<{ upload_url: string; s3_key: string; expires_in: number }> {
    // Validate content type
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(params.contentType)) {
      throw new BadRequestException(`Content type ${params.contentType} not allowed`);
    }

    // Generate S3 key
    const ext = params.contentType.split('/')[1];
    const key = `${params.fileType}/${params.userId}/${randomUUID()}.${ext}`;

    // Generate presigned URL (client uploads directly to S3)
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: params.contentType,
      // Max file size enforced via content-length-range condition
      // Note: presigned URL doesn't natively enforce size; client must be trusted
      // For MVP: accept this limitation. Add Lambda@Edge validation post-MVP.
    });

    const upload_url = await getSignedUrl(this.s3, command, { expiresIn: 900 });
    return { upload_url, s3_key: key, expires_in: 900 };
  }

  async confirmUpload(s3Key: string, userId: string): Promise<void> {
    // Verify the file actually exists in S3
    try {
      await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: s3Key }));
    } catch {
      throw new BadRequestException('File not found in storage. Please upload again.');
    }

    // Enqueue thumbnail generation
    await this.photoResizeQueue.add('generate-thumbnail', {
      s3_key: s3Key,
      user_id: userId,
    });
  }
}
```

**Photo resize processor — using `sharp`:**

```typescript
// modules/media/processors/photo-resize.processor.ts
import sharp from 'sharp';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

@Processor('photo-resize')
export class PhotoResizeProcessor {

  @Process('generate-thumbnail')
  async generateThumbnail(job: Job<{ s3_key: string }>) {
    const { s3_key } = job.data;

    // 1. Download original from S3
    const { Body } = await this.s3.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: s3_key,
    }));
    const originalBuffer = await streamToBuffer(Body);

    // 2. Resize with sharp
    const thumbnailBuffer = await sharp(originalBuffer)
      .resize(400, 400, { fit: 'cover', position: 'centre' })
      .webp({ quality: 80 })
      .toBuffer();

    // 3. Upload thumbnail
    const thumbnailKey = s3_key.replace(/\.[^.]+$/, '_thumb.webp');
    await this.s3.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: thumbnailKey,
      Body: thumbnailBuffer,
      ContentType: 'image/webp',
    }));

    // 4. Update database record with thumbnail key
    await this.mediaRepo.update(
      { s3_key },
      { thumbnail_key: thumbnailKey },
    );
  }
}
```

---

### Week 4: Razorpay Core Integration

**The webhook receiver — the most security-critical code you will write:**

```typescript
// modules/payments/payments.controller.ts

// IMPORTANT: This route uses raw body parser (configured in main.ts by PE1)
// DO NOT add any NestJS body transformation to this route
@Post('webhook')
@HttpCode(200)
async handleWebhook(
  @Req() req: RawBodyRequest,
  @Headers('x-razorpay-signature') signature: string,
) {
  // Step 1: Verify signature BEFORE any processing
  const rawBody = req.rawBody; // Available because of express.raw() in main.ts
  if (!rawBody) {
    this.logger.error('Razorpay webhook received with no raw body');
    throw new BadRequestException();
  }

  const expectedSignature = createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  // Use timing-safe comparison to prevent timing attacks
  if (!timingSafeEqual(
    Buffer.from(signature ?? '', 'hex'),
    Buffer.from(expectedSignature, 'hex'),
  )) {
    this.logger.warn({ signature }, 'Razorpay webhook signature mismatch');
    throw new UnauthorizedException();
  }

  const event = JSON.parse(rawBody.toString());
  this.logger.info({ event_type: event.event }, 'Razorpay webhook received');

  // Step 2: Enqueue to BullMQ — DO NOT process synchronously
  // Razorpay expects a 200 response within 5 seconds
  // Processing can take longer — always enqueue
  await this.paymentEventsQueue.add(
    'process-event',
    event,
    {
      // Use Razorpay's event ID as BullMQ job ID for deduplication
      // If Razorpay retries the same event, BullMQ discards the duplicate
      jobId: event.id ?? `${event.event}_${Date.now()}`,
      attempts: 5,
      backoff: { type: 'exponential', delay: 10000 },
    },
  );

  return { status: 'queued' };
}
```

**Payment events processor:**

```typescript
// modules/payments/processors/payment-events.processor.ts

@Processor('payment-events')
export class PaymentEventsProcessor {

  @Process('process-event')
  async processEvent(job: Job<RazorpayWebhookEvent>) {
    const event = job.data;
    this.logger.info({ event_type: event.event, job_id: job.id }, 'Processing payment event');

    switch (event.event) {
      case 'payment.captured':
        await this.handlePaymentCaptured(event);
        break;
      case 'payment.failed':
        await this.handlePaymentFailed(event);
        break;
      case 'transfer.processed':
        await this.handleTransferProcessed(event);
        break;
      case 'transfer.failed':
        await this.handleTransferFailed(event);
        break;
      default:
        this.logger.info({ event_type: event.event }, 'Unhandled Razorpay event — ignoring');
    }
  }

  private async handlePaymentCaptured(event: RazorpayWebhookEvent) {
    const orderId = event.payload.payment.entity.order_id;

    // Use transaction + pessimistic lock for idempotency
    await this.db.transaction(async (manager) => {
      const payment = await manager.findOneOrFail(Payment, {
        where: { razorpay_order_id: orderId },
        lock: { mode: 'pessimistic_write' },
      });

      // Idempotency check — if already captured, this is a duplicate webhook
      if (payment.status === PaymentStatus.CAPTURED) {
        this.logger.info({ order_id: orderId }, 'Duplicate payment.captured event — skipping');
        return;
      }

      await manager.update(Payment, payment.id, {
        razorpay_payment_id: event.payload.payment.entity.id,
        status: PaymentStatus.CAPTURED,
        razorpay_fee: event.payload.payment.entity.fee / 100, // Convert paise to rupees
      });
    });

    // Notify both parties (outside transaction — notifications can fail without rolling back payment)
    const payment = await this.paymentRepo.findOne({
      where: { razorpay_order_id: orderId },
      relations: ['job'],
    });

    await this.notificationsService.send({
      user_id: payment.customer_id,
      type: NotificationEventType.PAYMENT_CAPTURED,
      data: { job_id: payment.job_id },
    });
    await this.notificationsService.send({
      user_id: payment.worker_id,  // Note: worker_id here is the user_id, not worker table id
      type: NotificationEventType.JOB_MATCHED,
      data: { job_id: payment.job_id },
    });
  }
}
```

---

### Week 5: Escrow + Payout Processor

**The payout queue — the 24-hour dispute window is critical:**

```typescript
// modules/payments/payments.service.ts

async queuePayout(paymentId: string): Promise<void> {
  const payment = await this.paymentRepo.findOneOrFail({ where: { id: paymentId } });

  if (payment.status !== PaymentStatus.CAPTURED) {
    throw new BadRequestException(`Payment ${paymentId} not in captured state`);
  }

  const disputeWindowHours = 24;
  const disputeWindowExpiry = addHours(new Date(), disputeWindowHours);

  await this.paymentRepo.update(paymentId, {
    status: PaymentStatus.PAYOUT_PENDING,
    dispute_window_expires_at: disputeWindowExpiry,
  });

  // Enqueue payout with a delay of 24 hours
  // In staging: use 1 minute delay for testing (controlled by env var)
  const delayMs = process.env.NODE_ENV === 'production'
    ? disputeWindowHours * 60 * 60 * 1000
    : 60 * 1000; // 1 minute in staging

  await this.payoutsQueue.add(
    'execute-payout',
    { payment_id: paymentId },
    {
      delay: delayMs,
      jobId: `payout_${paymentId}`,  // Named job — allows cancellation
      attempts: 3,
      backoff: { type: 'exponential', delay: 30000 },
    },
  );

  this.logger.info({ payment_id: paymentId, delay_ms: delayMs }, 'Payout queued');
}

// Called when dispute is raised — cancels the pending payout
async cancelPendingPayout(paymentId: string): Promise<void> {
  // Remove the BullMQ job by its named ID
  const job = await this.payoutsQueue.getJob(`payout_${paymentId}`);
  if (job && (await job.getState()) === 'delayed') {
    await job.remove();
    this.logger.info({ payment_id: paymentId }, 'Payout cancelled due to dispute');
  }
}
```

**Payout executor:**

```typescript
@Processor('payouts')
export class PayoutsProcessor {

  @Process('execute-payout')
  async executePayout(job: Job<{ payment_id: string }>) {
    const { payment_id } = job.data;
    this.logger.info({ payment_id }, 'Executing worker payout');

    const payment = await this.paymentRepo.findOneOrFail({
      where: { id: payment_id },
      relations: ['worker', 'worker.payout_account'],
    });

    // Safety checks
    if (payment.status !== PaymentStatus.PAYOUT_PENDING) {
      this.logger.warn({ payment_id, status: payment.status }, 'Payout not in pending state — skipping');
      return;
    }

    // Check no open disputes
    const openDispute = await this.disputeRepo.findOne({
      where: { job_id: payment.job_id, status: In(['open', 'in_review']) },
    });
    if (openDispute) {
      this.logger.warn({ payment_id }, 'Open dispute found — payout held');
      return; // BullMQ will not retry — dispute handler will re-queue if resolved
    }

    // Check worker has a valid payout account
    if (!payment.worker.payout_account?.razorpay_fund_account_id) {
      this.logger.error({ payment_id, worker_id: payment.worker_id }, 'Worker has no payout account');
      // Alert ops via Slack webhook
      await this.alertOps(`Worker ${payment.worker_id} has no payout account for payment ${payment_id}`);
      throw new Error('No payout account'); // Will retry 3 times then dead-letter
    }

    // Execute transfer via Razorpay Route
    try {
      const transfer = await this.razorpay.transfers.create({
        account: payment.worker.payout_account.razorpay_fund_account_id,
        amount: Math.round(payment.worker_payout * 100), // Convert to paise
        currency: 'INR',
        notes: { payment_id, job_id: payment.job_id },
      });

      await this.paymentRepo.update(payment_id, {
        razorpay_transfer_id: transfer.id,
        status: PaymentStatus.PAID_OUT,
        payout_settled_at: new Date(),
      });

      // Notify worker
      await this.notificationsService.send({
        user_id: payment.worker_id,
        type: NotificationEventType.PAYOUT_COMPLETED,
        data: { amount: payment.worker_payout, transfer_id: transfer.id },
      });

      this.logger.info({
        payment_id,
        worker_id: payment.worker_id,
        amount: payment.worker_payout,
      }, 'Payout executed successfully');

    } catch (err) {
      this.logger.error({ payment_id, error: err.message }, 'Razorpay transfer failed');
      await this.alertOps(`Payout failed for payment ${payment_id}: ${err.message}`);
      throw err; // Let BullMQ retry
    }
  }
}
```

**Refund implementation:**

```typescript
async refundPayment(params: { paymentId: string; amount: number; reason: string }) {
  const payment = await this.paymentRepo.findOneOrFail({
    where: { id: params.paymentId },
  });

  if (!payment.razorpay_payment_id) {
    throw new BadRequestException('Payment not captured — cannot refund');
  }

  const refund = await this.razorpay.payments.refund(payment.razorpay_payment_id, {
    amount: Math.round(params.amount * 100),  // Paise
    notes: { reason: params.reason, payment_id: params.paymentId },
  });

  const isFullRefund = params.amount >= payment.gross_amount;
  await this.paymentRepo.update(params.paymentId, {
    status: isFullRefund ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED,
  });

  // Cancel any pending payout
  await this.cancelPendingPayout(params.paymentId);

  this.logger.info({
    payment_id: params.paymentId,
    refund_id: refund.id,
    amount: params.amount,
  }, 'Refund processed');

  return refund;
}
```

---

### Week 6: Chat (Socket.IO Gateway)

**The gateway — authentication at handshake, not per-message:**

```typescript
// modules/chat/chat.gateway.ts

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(','),
    credentials: true,
  },
  transports: ['websocket', 'polling'], // polling fallback for bad 4G
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {

  @WebSocketServer()
  server: Server;

  // Track userId → Set<socketId> for offline detection
  private userSockets = new Map<string, Set<string>>();

  async handleConnection(socket: Socket) {
    try {
      // Auth via JWT in query param (mobile apps can't set headers on WS upgrade)
      const token = socket.handshake.query.token as string;
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: process.env.JWT_SECRET,
      });

      socket.data.userId = payload.sub;
      socket.data.role = payload.role;

      // Track connection
      const existing = this.userSockets.get(payload.sub) ?? new Set();
      existing.add(socket.id);
      this.userSockets.set(payload.sub, existing);

      // Join all chat rooms this user participates in
      const rooms = await this.chatService.getUserChatRooms(payload.sub);
      rooms.forEach(room => socket.join(`room:${room.id}`));

      this.logger.info({
        user_id: payload.sub,
        socket_id: socket.id,
        rooms: rooms.length,
      }, 'Socket connected');

    } catch (err) {
      this.logger.warn({ error: err.message }, 'Socket auth failed — disconnecting');
      socket.disconnect(true);
    }
  }

  async handleDisconnect(socket: Socket) {
    const userId = socket.data.userId;
    if (userId) {
      const sockets = this.userSockets.get(userId);
      sockets?.delete(socket.id);
      if (sockets?.size === 0) this.userSockets.delete(userId);
    }
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() socket: Socket,
    @MessageBody() dto: SendMessageDto,
  ) {
    const userId = socket.data.userId;

    // Verify user has access to this room
    const room = await this.chatService.getRoomIfAuthorized(dto.room_id, userId);
    if (!room) {
      throw new WsException('Not authorised for this chat room');
    }

    // Persist message
    const message = await this.chatService.createMessage({
      room_id: dto.room_id,
      sender_id: userId,
      body: dto.body?.substring(0, 1000), // Enforce length limit
      photo_key: dto.photo_key,
      msg_type: dto.photo_key ? 'photo' : 'text',
    });

    // Emit to all room participants (including sender — confirms delivery)
    this.server.to(`room:${room.id}`).emit('message', {
      id: message.id,
      room_id: room.id,
      sender_id: message.sender_id,
      body: message.body,
      photo_key: message.photo_key,
      msg_type: message.msg_type,
      created_at: message.created_at,
    });

    // If recipient is offline, send push notification
    const recipientId = room.customer_id === userId ? room.worker_id : room.customer_id;
    const recipientOnline = (this.userSockets.get(recipientId)?.size ?? 0) > 0;

    if (!recipientOnline) {
      await this.notificationsQueue.add('chat-notification', {
        recipient_id: recipientId,
        sender_name: socket.data.name,
        preview: dto.body?.substring(0, 50) ?? '📷 Photo',
        job_id: room.job_id,
        room_id: room.id,
      });
    }
  }

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() socket: Socket,
    @MessageBody() dto: { room_id: string; message_id: string },
  ) {
    await this.chatService.markMessagesRead(dto.room_id, socket.data.userId, dto.message_id);
    // Emit read receipt to the other party
    this.server.to(`room:${dto.room_id}`).emit('read_receipt', {
      room_id: dto.room_id,
      read_by: socket.data.userId,
      up_to_message_id: dto.message_id,
    });
  }

  // Called by PE1's job service when job status changes
  // Inserts a system message visible in the chat timeline
  async sendSystemMessage(jobId: string, text: string) {
    const room = await this.chatService.getRoomByJobId(jobId);
    if (!room) return;

    const message = await this.chatService.createMessage({
      room_id: room.id,
      sender_id: null, // system message
      body: text,
      msg_type: 'system',
    });

    this.server.to(`room:${room.id}`).emit('message', message);
  }
}
```

---

### Week 7: Wire Notifications into Payment Events

After PE1 ships the `NotificationsService` (by end of Week 6), wire all payment-related notifications:

```typescript
// In payment-events.processor.ts, add notification calls for each event:

// payment.captured:
await this.notificationsService.send({
  user_id: payment.customer_id,
  type: NotificationEventType.PAYMENT_CAPTURED,
  data: { job_id: payment.job_id, worker_name: workerName },
});

// payout.completed:
await this.notificationsService.send({
  user_id: workerId,  // worker's user_id
  type: NotificationEventType.PAYOUT_COMPLETED,
  data: { amount: payment.worker_payout, job_category: jobCategory },
});

// dispute.raised:
// Notify both parties AND send email/Slack to ops
await Promise.all([
  this.notificationsService.send({ user_id: customerId, type: NotificationEventType.DISPUTE_RAISED, data }),
  this.notificationsService.send({ user_id: workerId, type: NotificationEventType.DISPUTE_RAISED, data }),
  this.alertOps(`Dispute raised: job ${jobId}`), // Slack webhook
]);
```

Also implement `POST /v1/jobs/:id/dispute`:

```typescript
// Note: This endpoint lives in your module (payment-adjacent), not PE1's jobs module
async raiseDispute(jobId: string, raisedBy: string, dto: RaiseDisputeDto) {
  return this.db.transaction(async (manager) => {
    const job = await manager.findOneOrFail(Job, {
      where: { id: jobId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!['in_progress', 'completed'].includes(job.status)) {
      throw new BadRequestException('Can only dispute an in-progress or completed job');
    }

    // Check dispute window hasn't closed (24h after completion)
    if (job.status === 'completed') {
      const payment = await manager.findOneOrFail(Payment, { where: { job_id: jobId } });
      if (new Date() > payment.dispute_window_expires_at) {
        throw new BadRequestException('Dispute window has closed (24 hours after completion)');
      }
    }

    // Create dispute
    const dispute = await manager.save(Dispute, {
      job_id: jobId,
      raised_by: raisedBy,
      reason: dto.reason,
      description: dto.description,
      evidence_keys: dto.evidence_keys ?? [],
    });

    // Cancel pending payout
    const payment = await manager.findOne(Payment, { where: { job_id: jobId } });
    if (payment) await this.cancelPendingPayout(payment.id);

    // Transition job to DISPUTED
    await manager.update(Job, jobId, { status: JobStatus.DISPUTED });

    return dispute;
  });
}
```

---

### Week 8: Full Payment Flow Testing

Dedicate this full week to end-to-end payment testing on staging. Use Razorpay's test cards and test UPI:

**Razorpay test credentials:**
- Test card: `4111 1111 1111 1111`, any future expiry, any CVV
- Test UPI: `success@razorpay` (simulates success), `failure@razorpay` (simulates failure)
- Webhook simulator: available in Razorpay dashboard → Webhooks → Test webhook

**Test matrix — run every scenario:**

```
Scenario 1: Happy path
  Create order → pay with test card → webhook fires → payment captured
  → job marked complete → payout queued → delay elapses → payout executed
  → worker UPI receives ₹ (test mode)
  Expected: All status transitions correct. Worker notified at each step.

Scenario 2: Duplicate webhook
  Replay the same payment.captured webhook twice
  Expected: Second call is a no-op. Payment status not changed to 'captured' twice.

Scenario 3: Payment failure
  Create order → pay → webhook: payment.failed
  Expected: payment.status = 'failed', job reverts to 'bidding', customer notified.

Scenario 4: Dispute raised within window
  Job completed → payout queued → raise dispute BEFORE 24h window closes
  Expected: BullMQ payout job cancelled. Payment holds. Ops can see in dispute queue.

Scenario 5: Dispute raised after window
  Job completed → wait for dispute window to expire → try to raise dispute
  Expected: 400 Bad Request with 'Dispute window has closed'.

Scenario 6: Refund via admin
  Dispute raised → admin resolves with 'full_refund'
  Expected: Razorpay refund issued. Payment status = 'refunded'. Both parties notified.

Scenario 7: Worker no payout account
  Job completed → payout queued → worker has no UPI/bank linked
  Expected: Payout processor throws, retries 3 times, goes to dead-letter queue. Ops alerted.

Scenario 8: Razorpay Route transfer fails
  Trigger failure via Razorpay test mode
  Expected: Retry with exponential backoff × 3. Dead-letter after 3 failures. Ops alerted.
```

Document results for each scenario. Fix failures before Week 9.

---

### Week 9: Chat Polish + Typing Indicators

```typescript
@SubscribeMessage('typing_start')
handleTypingStart(@ConnectedSocket() socket: Socket, @MessageBody() dto: { room_id: string }) {
  // Broadcast to room EXCEPT the sender
  socket.to(`room:${dto.room_id}`).emit('user_typing', {
    room_id: dto.room_id,
    user_id: socket.data.userId,
  });
}

@SubscribeMessage('typing_stop')
handleTypingStop(@ConnectedSocket() socket: Socket, @MessageBody() dto: { room_id: string }) {
  socket.to(`room:${dto.room_id}`).emit('user_stopped_typing', {
    room_id: dto.room_id,
    user_id: socket.data.userId,
  });
}
```

**REST fallback for missed messages (called by PE3 when app reconnects):**
```typescript
@Get('rooms/:jobId')
@UseGuards(JwtAuthGuard)
async getChatHistory(
  @Param('jobId') jobId: string,
  @CurrentUser() user: User,
  @Query('after') afterMessageId?: string,  // Cursor: fetch messages after this ID
  @Query('limit') limit = 50,
) {
  const room = await this.chatService.getRoomIfAuthorized(jobId, user.id);
  if (!room) throw new NotFoundException();

  return this.chatService.getMessages(room.id, { afterMessageId, limit, userId: user.id });
}
```

---

### Weeks 12-13: Reconciliation + Dead-Letter Handling

**Daily reconciliation script:**

```typescript
// scripts/reconcile-payments.ts
// Run as a cron job daily at 6am IST

async function reconcile() {
  const since = subDays(new Date(), 1); // Last 24 hours

  // Find payments stuck in payout_pending for >72 hours
  const stuck = await paymentRepo.find({
    where: {
      status: PaymentStatus.PAYOUT_PENDING,
      updated_at: LessThan(subHours(new Date(), 72)),
    },
  });

  if (stuck.length > 0) {
    logger.error({ count: stuck.length, ids: stuck.map(p => p.id) }, 'Stuck payouts detected');
    await alertOps(`⚠️ ${stuck.length} payouts stuck >72h: ${stuck.map(p => p.id).join(', ')}`);
  }

  // Cross-check with Razorpay: fetch transfers from last 24h and compare
  const rzpTransfers = await razorpay.transfers.all({
    from: Math.floor(since.getTime() / 1000),
  });

  for (const transfer of rzpTransfers.items) {
    const payment = await paymentRepo.findOne({
      where: { razorpay_transfer_id: transfer.id },
    });
    if (!payment) {
      logger.error({ transfer_id: transfer.id }, 'Razorpay transfer with no matching payment record');
      await alertOps(`🚨 Razorpay transfer ${transfer.id} has no matching payment record`);
    }
  }

  logger.info({ stuck_count: stuck.length }, 'Reconciliation complete');
}
```

---

### Week 14: Security Audit (Your Surface)

Run through this checklist systematically — do not skip:

```
Authentication:
[ ] All payment routes have @UseGuards(JwtAuthGuard) — verify with grep
[ ] Webhook route does NOT have JwtAuthGuard (it uses HMAC instead)
[ ] Admin routes for dispute resolution have RolesGuard('admin')
[ ] No payment amount comes from client — always computed server-side

Data Security:
[ ] Bank account numbers encrypted with AES-256-GCM before storage
[ ] UPI IDs stored in plaintext (not sensitive — acceptable)
[ ] Razorpay key_secret NEVER appears in logs (grep CloudWatch for it)
[ ] Bank account numbers NEVER appear in logs (grep for account patterns)
[ ] FCM tokens not logged at info level (they're long and add no debug value)

Webhook Security:
[ ] HMAC verification uses timingSafeEqual (not ===)
[ ] Raw body available on webhook route (test by sending manual request)
[ ] Invalid HMAC returns 401, no processing

Payment Integrity:
[ ] Payment amount always computed: bid.amount × 1 (never from request body)
[ ] Commission computed server-side: amount × 0.15
[ ] Worker payout computed server-side: amount × 0.85
[ ] Paise conversion always: Math.round(rupees × 100) — no floating point errors

Rate Limiting:
[ ] Payment initiation: max 3 orders per customer per hour
[ ] Payout account creation: max 5 attempts per worker per day
[ ] Dispute raising: max 1 per job (enforced at DB unique constraint level)
```

---

## Your Quality Bar

- Every payment state transition must be logged with: payment_id, job_id, from_status, to_status, amount
- Every failed Razorpay API call must be logged with full error + alert to Slack
- No amounts ever computed on the client — all financial figures computed and returned by the server
- All BullMQ processors must have dead-letter handling — no silent failures
- Webhook handler must respond within 3 seconds — always enqueue, never process synchronously

---

## Your Weekly Deliverable Summary

| Week | Must Ship |
|---|---|
| 1-2 | Razorpay application submitted, SDK prototyped, Socket.IO studied |
| 3 | Payout accounts (UPI + bank + penny drop), Media module (presigned URLs + resize) |
| 4 | Razorpay order creation, webhook receiver, payment events processor |
| 5 | Payout processor (BullMQ + Route), refund, dispute creation |
| 6 | Chat gateway (Socket.IO), message persistence, offline push queue |
| 7 | Notifications wired to payment events, dispute endpoint live |
| 8 | Full payment flow end-to-end tested on staging (all 8 scenarios) |
| 9 | Chat polish (typing indicators, system messages, REST fallback) |
| 10 | Security hardening (payment surface) |
| 11 | Full stack integration support |
| 12-13 | Reconciliation script, dead-letter handling, manual retry admin endpoint |
| 14 | Security audit (full payment surface checklist) |
| 15-16 | Razorpay live mode, production smoke test, soft launch support |

---

*PE2 Briefing — KaamWala MVP — v1.0 — June 2026*
*Primary contacts: CTO (architecture questions), PE1 (jobs/bids interface questions), PE3 (chat UX questions)*
