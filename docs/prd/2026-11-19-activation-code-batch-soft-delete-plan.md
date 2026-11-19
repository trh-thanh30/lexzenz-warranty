# Kế hoạch triển khai Soft Delete lô mã kích hoạt

## 1. Bối cảnh

Hệ thống hiện hỗ trợ tạo, cập nhật, in, gia hạn và thu hồi lô mã kích hoạt nhưng chưa có cơ chế xóa mềm một lô khỏi khu vực vận hành.

Lô mã có thể đã phát sinh nhiều dữ liệu liên quan:

- Mã đã in thành tem chữ hoặc QR.
- Mã đã gán cho sản phẩm.
- Yêu cầu kích hoạt đang chờ xử lý.
- Bảo hành đã được kích hoạt.
- Lịch sử đổi prefix và alias của mã cũ.
- File PDF và tiến trình in.

Vì vậy không được xóa vật lý lô hoặc tự động xóa dữ liệu liên quan.

## 2. Mục tiêu

- Cho phép quản trị viên xóa mềm một lô mã kích hoạt.
- Ẩn lô đã xóa khỏi danh sách và các luồng vận hành mặc định.
- Giữ nguyên dữ liệu mã, bảo hành, lịch sử và file in để đối soát.
- Cho phép xem lại và khôi phục lô đã xóa.
- Gộp thu hồi mã chưa kích hoạt và xóa mềm lô thành một thao tác nguyên tử.

## 3. Nguyên tắc nghiệp vụ

Khi xóa lô, hệ thống chủ động thu hồi toàn bộ mã `AVAILABLE` đủ điều kiện rồi mới chuyển vòng đời của **lô mã** sang đã xóa.

Phân biệt rõ:

- **Xóa mềm lô:** thu hồi mã chưa kích hoạt đủ điều kiện, sau đó ẩn và lưu trữ lô khỏi khu vực vận hành trong cùng transaction.
- **Khôi phục lô:** đưa lô trở lại khu vực vận hành, không tự khôi phục mã đã thu hồi.

### 3.1. Điều kiện được xóa

Chỉ cho phép xóa mềm khi:

- Không còn mã `AVAILABLE` đang được bảo vệ bởi yêu cầu kích hoạt hoặc hồ sơ bảo hành.
- Không còn mã ở trạng thái `PENDING_APPROVAL`.
- Không còn tiến trình in ở trạng thái `QUEUED` hoặc `PROCESSING`.

Các trạng thái sau không chặn thao tác xóa:

- `ACTIVATED`.
- `EXPIRED`.
- `REVOKED`.
- `REPLACED`.

Mã `AVAILABLE` không bị bảo vệ sẽ được tự động thu hồi và gỡ khỏi sản phẩm khi xác nhận xóa.

Nếu lô còn yêu cầu kích hoạt chờ duyệt, người dùng phải hoàn tất hoặc từ chối yêu cầu trước khi xóa.

### 3.2. Hành vi sau khi xóa

Lô đã xóa:

- Không xuất hiện trong danh sách lô mặc định.
- Không xuất hiện trong dropdown chọn lô.
- Không được đổi tên hoặc prefix.
- Không được tạo thêm file in.
- Không được gia hạn.
- Không được dùng để gán mã cho sản phẩm.
- Không được thực hiện thêm action vận hành từ màn lô.
- Vẫn có thể được xem ở chế độ chỉ đọc để đối soát.

Soft delete không:

- Xóa `ActivationCode`.
- Xóa bảo hành đã kích hoạt.
- Xóa `ActivationCodeAlias`.
- Xóa lịch sử đổi prefix.
- Xóa `ActivationCodePrintJob` hoặc file PDF cũ.
- Tự chuyển mã `REVOKED` về `AVAILABLE` khi khôi phục.

Việc khôi phục lô không hoàn tác phần thu hồi đã thực hiện khi xóa.

## 4. Phạm vi database

### 4.1. Cập nhật `ActivationCodeBatch`

Bổ sung các trường:

```prisma
deleted_at    DateTime?
deleted_by_id String?   @db.Uuid

deleted_by User? @relation(
  "ActivationCodeBatchDeletedBy",
  fields: [deleted_by_id],
  references: [id],
  onDelete: Restrict
)

@@index([deleted_at])
@@index([deleted_by_id])
```

Bổ sung quan hệ ngược trong `User`:

```prisma
deleted_activation_code_batches ActivationCodeBatch[] @relation("ActivationCodeBatchDeletedBy")
```

### 4.2. Migration

Migration thực hiện:

- Thêm `deleted_at` nullable.
- Thêm `deleted_by_id` nullable.
- Tạo foreign key tới `User`.
- Tạo index phục vụ lọc lô đang hoạt động/đã xóa.

Không cần backfill vì toàn bộ lô hiện tại mặc định có `deleted_at = NULL`.

Không thay đổi hoặc xóa foreign key hiện có của mã, print job, alias và lịch sử prefix.

## 5. Shared contract và permission

### 5.1. Permission

Bổ sung permission riêng:

```text
ACTIVATION_CODE_BATCH_DELETE
```

Permission này phụ thuộc vào:

```text
ACTIVATION_CODE_BATCH_VIEW
```

Cập nhật:

- Prisma permission enum.
- Shared permission constants.
- Permission dependency map.
- Seed quyền cho vai trò Admin phù hợp.
- Bản dịch quyền tiếng Việt và tiếng Anh.

Không dùng chung permission `ACTIVATION_CODE_BATCH_REVOKE`: việc thu hồi trong luồng này là bước nội bộ của thao tác xóa lô và chỉ người có quyền xóa mới được thực hiện.

### 5.2. Response contract

Mở rộng dữ liệu lô:

```ts
type ActivationCodeBatchListItem = {
  // Existing fields...
  deletedAt: string | null;
  deletedBy: {
    id: string;
    name: string;
  } | null;
};
```

### 5.3. Filter contract

Bổ sung:

```ts
type ActivationCodeBatchDeletionStatus = "ACTIVE" | "DELETED" | "ALL";
```

Giá trị mặc định:

```text
ACTIVE
```

## 6. Phạm vi API

### 6.1. Xem trước điều kiện xóa

Endpoint:

```http
GET /activation-code-batches/:id/delete-preview
```

Permission:

```text
ACTIVATION_CODE_BATCH_DELETE
```

Response dự kiến:

```ts
type ActivationCodeBatchDeletePreview = {
  batchId: string;
  availableCount: number;
  revocableCount: number;
  protectedAvailableCount: number;
  pendingApprovalCount: number;
  runningPrintJobCount: number;
  activatedCount: number;
  canDelete: boolean;
};
```

### 6.2. Xóa mềm

Endpoint:

```http
DELETE /activation-code-batches/:id
```

Luồng xử lý:

1. Kiểm tra lô tồn tại và chưa bị xóa.
2. Đếm mã `AVAILABLE` có thể thu hồi và mã `AVAILABLE` đang được bảo vệ.
3. Đếm mã `PENDING_APPROVAL`.
4. Đếm print job `QUEUED` hoặc `PROCESSING`.
5. Nếu có blocker, trả lỗi nghiệp vụ tương ứng.
6. Thu hồi toàn bộ mã `AVAILABLE` đủ điều kiện và xóa liên kết sản phẩm.
7. Cập nhật `deleted_at` và `deleted_by_id`.
8. Trả thông tin lô vừa xóa cùng `revokedCount`.

Kiểm tra và cập nhật phải nằm trong cùng transaction để tránh race condition giữa preview và thao tác xóa.

Mã lỗi dự kiến:

```text
ACTIVATION_CODE_BATCH_DELETE_PROTECTED_CODES
ACTIVATION_CODE_BATCH_DELETE_PENDING_REQUESTS
ACTIVATION_CODE_BATCH_DELETE_PRINT_IN_PROGRESS
ACTIVATION_CODE_BATCH_ALREADY_DELETED
```

### 6.3. Khôi phục

Endpoint:

```http
PATCH /activation-code-batches/:id/restore
```

Chỉ cập nhật:

```ts
{
  deleted_at: null,
  deleted_by_id: null,
}
```

Khôi phục không thay đổi trạng thái của bất kỳ mã kích hoạt nào.

### 6.4. Use case cần bổ sung

```text
GetActivationCodeBatchDeletePreviewUseCase
SoftDeleteActivationCodeBatchUseCase
RestoreActivationCodeBatchUseCase
```

Controller chỉ nhận request, kiểm tra actor và gọi use case. Business rule nằm trong use case/repository.

## 7. Repository và phạm vi query

### 7.1. Danh sách lô

`ActivationCodeBatchesRepository.list` áp dụng:

- `ACTIVE`: `deleted_at = NULL`.
- `DELETED`: `deleted_at IS NOT NULL`.
- `ALL`: không áp dụng điều kiện `deleted_at`.

Danh sách mặc định sử dụng `ACTIVE`.

### 7.2. Query phục vụ vận hành

Các query sau phải loại lô đã xóa hoặc trả lỗi không tìm thấy:

- `findWithCodes`.
- `listAvailableByProduct`.
- `updateBatch`.
- `extendBatchExpiry`.
- `getRevokePreview`.
- `revokeBatch`.
- Tạo print job.
- Gán mã tự động theo `batchId`.
- Dropdown chọn lô mã.

Khi lọc `ActivationCode`, điều kiện cần đi qua quan hệ batch:

```ts
batch: {
  deleted_at: null,
}
```

### 7.3. Trang chi tiết lô đã xóa

Luồng đọc chi tiết cần hỗ trợ đọc lô đã xóa khi người dùng đi từ filter `DELETED` hoặc `ALL`.

Trang này chỉ phục vụ đối soát và không được trả các action vận hành.

### 7.4. Báo cáo

Báo cáo và export lịch sử vẫn giữ dữ liệu thuộc lô đã xóa để không làm sai số liệu đã phát sinh.

Nếu cần phân biệt, có thể bổ sung cột hoặc filter `Lô đã xóa`, nhưng không loại dữ liệu mặc định khỏi báo cáo lịch sử.

## 8. Admin

### 8.1. Bộ lọc danh sách

Thêm bộ lọc trạng thái lô:

- Đang sử dụng.
- Đã xóa.
- Tất cả.

Bộ lọc này tách biệt với bộ lọc trạng thái mã hiện có.

### 8.2. Hiển thị lô đã xóa

Lô đã xóa hiển thị:

- Badge `Đã xóa`.
- Người xóa.
- Thời gian xóa.
- Action `Xem chi tiết`.
- Action `Khôi phục lô` nếu có permission.

Ẩn các action:

- Cập nhật tên/prefix.
- In tem chữ.
- In tem QR.
- Gia hạn.
- Thu hồi.

### 8.3. Dialog xác nhận xóa

Dialog tải delete preview trước khi xác nhận.

Nội dung chính:

> Xóa lô sẽ thu hồi toàn bộ mã chưa kích hoạt đủ điều kiện rồi ẩn lô khỏi khu vực vận hành. Dữ liệu bảo hành, lịch sử và file in cũ không bị xóa. Khôi phục lô không khôi phục các mã đã thu hồi.

Nếu có blocker:

- Hiển thị số mã khả dụng.
- Hiển thị số mã chờ duyệt.
- Hiển thị số tiến trình in đang chạy.
- Disable nút xác nhận.
- Hướng dẫn thao tác cần xử lý trước.

### 8.4. Dialog khôi phục

Nội dung cần ghi rõ:

> Khôi phục chỉ đưa lô trở lại danh sách vận hành. Các mã đã thu hồi không tự động được kích hoạt lại.

### 8.5. Trang chi tiết

Nếu lô đã xóa:

- Hiển thị banner trạng thái.
- Hiển thị người xóa và thời gian xóa.
- Cho phép xem danh sách mã để đối soát.
- Ẩn toàn bộ action thay đổi dữ liệu.
- Hiển thị nút khôi phục nếu có quyền.

## 9. Cache, worker và print job

- Không xóa file PDF đã hoàn thành.
- Không xóa print job cũ.
- Không cho tạo print job mới từ lô đã xóa.
- Không cho xóa lô khi job đang `QUEUED` hoặc `PROCESSING`.
- Worker đã nhận job phải tiếp tục xử lý nếu lô bị xóa sau khi worker bắt đầu; transaction xóa cần ngăn trường hợp này bằng kiểm tra running job.
- Không cần tăng template version vì soft delete không thay đổi nội dung tem.

## 10. Kiểm thử

### 10.1. API use case

- Xóa được lô chỉ chứa mã terminal.
- Tự thu hồi toàn bộ mã `AVAILABLE` đủ điều kiện khi xóa.
- Không xóa lô còn mã `AVAILABLE` đang được bảo vệ.
- Không xóa lô còn `PENDING_APPROVAL`.
- Không xóa lô còn print job đang chạy.
- Không xóa lại lô đã xóa.
- Ghi đúng `deleted_at` và `deleted_by_id`.
- Khôi phục lô đã xóa.
- Khôi phục lô đang active có hành vi idempotent hoặc trả lỗi theo convention được chọn.
- Khôi phục không thay đổi trạng thái mã.

### 10.2. Repository

- Danh sách mặc định loại lô đã xóa.
- Filter `DELETED` chỉ trả lô đã xóa.
- Filter `ALL` trả cả hai loại.
- `listAvailableByProduct` loại mã thuộc lô đã xóa.
- Các write query không thao tác trên lô đã xóa.
- Transaction xử lý đúng khi trạng thái lô thay đổi đồng thời.

### 10.3. Regression

- Tạo lô vẫn hoạt động.
- Đổi tên/prefix vẫn hoạt động với lô active.
- Alias mã cũ vẫn được nhận diện.
- Thu hồi lô vẫn hoạt động.
- Gia hạn vẫn hoạt động.
- In tem chữ và QR vẫn hoạt động.
- Gán mã vào sản phẩm vẫn hoạt động.
- Bảo hành đã kích hoạt không bị ảnh hưởng.
- Báo cáo không bị mất dữ liệu lịch sử.

### 10.4. Admin

- Filter trạng thái lô gửi đúng query.
- Action xóa/khôi phục phụ thuộc permission.
- Dialog hiển thị đúng preview và blocker.
- Lô đã xóa không hiển thị action vận hành.
- Mutation thành công invalidate đúng query cache.
- Toast và thông báo lỗi được Việt hóa đầy đủ.
- Trang chi tiết lô đã xóa ở chế độ chỉ đọc.

## 11. Thứ tự triển khai

### Task 1 — Database và shared contract

- Cập nhật Prisma schema.
- Tạo migration.
- Bổ sung permission.
- Bổ sung type/filter/result trong shared package.
- Cập nhật seed và bản dịch permission.

### Task 2 — API soft delete lifecycle

- Tạo delete preview.
- Tạo soft-delete use case.
- Tạo restore use case.
- Bổ sung repository transaction.
- Bổ sung controller endpoints.
- Thêm unit test.

### Task 3 — Bảo vệ các luồng vận hành

- Lọc lô đã xóa khỏi danh sách mặc định và dropdown.
- Chặn update, print, extend, revoke và assignment.
- Giữ báo cáo lịch sử.
- Thêm repository/regression tests.

### Task 4 — Admin UI

- Thêm filter active/deleted/all.
- Thêm badge và metadata xóa.
- Thêm dialog xóa và khôi phục.
- Chuyển trang chi tiết lô đã xóa sang read-only.
- Bổ sung bản dịch và test giao diện.

### Task 5 — Kiểm tra và rollout

- Chạy lint, typecheck, test và build.
- Chạy migration trên staging.
- Kiểm thử tạo → thu hồi → xóa → xem lịch sử → khôi phục.
- Xác nhận báo cáo và bảo hành cũ không thay đổi.
- Deploy migration trước API, sau đó Admin.

## 12. Acceptance criteria

- Quản trị viên có quyền có thể xóa mềm một lô hợp lệ.
- Mã khả dụng đủ điều kiện được tự thu hồi; mã được bảo vệ, mã chờ duyệt hoặc print job đang chạy sẽ chặn thao tác xóa.
- Lô đã xóa không xuất hiện trong danh sách mặc định hoặc dropdown vận hành.
- Không thể cập nhật, in, gia hạn hoặc gán mã từ lô đã xóa.
- Có thể lọc, xem chi tiết và khôi phục lô đã xóa.
- Khôi phục không làm sống lại mã đã thu hồi.
- Mã đã kích hoạt và bảo hành liên quan không bị thay đổi.
- Alias, lịch sử prefix và file PDF cũ vẫn còn nguyên.
- Báo cáo lịch sử không mất dữ liệu.
- API và Admin pass lint, typecheck, test và build.

## 13. Quyết định cần giữ cố định khi triển khai

Hướng triển khai mặc định của kế hoạch này:

> Khi xóa mềm, hệ thống tự thu hồi mã `AVAILABLE` đủ điều kiện. Người dùng chỉ cần xử lý trước các mã đang được bảo vệ, mã `PENDING_APPROVAL` và print job đang chạy.

Quy tắc này giúp thao tác xóa không âm thầm thay đổi hiệu lực của hàng loạt mã và giữ ranh giới rõ ràng giữa `Thu hồi` và `Xóa mềm`.
