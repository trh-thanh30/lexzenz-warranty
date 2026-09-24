import { BadRequestError } from '@/common/response';
import { GetVietnamProvinceUseCase } from '@/modules/locations/use-cases/get-vietnam-province.use-case';
import { ContactSubmissionNotificationService } from '@/modules/contact-submissions/service/contact-submission-notification.service';
import type { CreateContactSubmissionBody } from '@repo/shared';
import { normalizeVietnamPhoneNumber } from '@repo/shared/utils';
import {
  CONTACT_CONSULTATION_TOPICS,
  CONTACT_SUBMISSION_LIMITS,
  VIETNAM_PHONE_NUMBER_PATTERN,
} from '@repo/shared/constants';
import { Injectable } from '@nestjs/common';
import { ContactSubmissionsRepository } from '../repository/contact-submissions.repository';
import { toContactSubmissionResponse } from '../contact-submissions.types';

@Injectable()
export class CreateContactSubmissionUseCase {
  constructor(
    private readonly repository: ContactSubmissionsRepository,
    private readonly getVietnamProvinceUseCase: GetVietnamProvinceUseCase,
    private readonly contactSubmissionNotificationService: ContactSubmissionNotificationService,
  ) {}

  async execute(input: CreateContactSubmissionBody) {
    const fullName = input.fullName.trim();
    const rawPhone = input.phone.trim();
    const phone = normalizeVietnamPhoneNumber(rawPhone);
    const content = input.content.trim();
    const consultationTopic = input.consultationTopic;
    const provinceCode = input.provinceCode.trim();
    const sourcePath = input.sourcePath?.trim() || null;

    if (!CONTACT_CONSULTATION_TOPICS.includes(consultationTopic)) {
      throw new BadRequestError('Consultation topic is invalid');
    }

    if (
      fullName.length < CONTACT_SUBMISSION_LIMITS.fullName.min ||
      fullName.length > CONTACT_SUBMISSION_LIMITS.fullName.max
    ) {
      throw new BadRequestError('Full name length is invalid');
    }

    if (
      phone.length < CONTACT_SUBMISSION_LIMITS.phone.min ||
      phone.length > CONTACT_SUBMISSION_LIMITS.phone.max ||
      !VIETNAM_PHONE_NUMBER_PATTERN.test(rawPhone)
    ) {
      throw new BadRequestError('Phone number is invalid');
    }

    if (
      content.length < CONTACT_SUBMISSION_LIMITS.content.min ||
      content.length > CONTACT_SUBMISSION_LIMITS.content.max
    ) {
      throw new BadRequestError('Contact message content length is invalid');
    }

    if (
      provinceCode.length < CONTACT_SUBMISSION_LIMITS.provinceCode.min ||
      provinceCode.length > CONTACT_SUBMISSION_LIMITS.provinceCode.max ||
      !/^\d+$/.test(provinceCode)
    ) {
      throw new BadRequestError('Contact submission province is invalid');
    }

    if (
      sourcePath &&
      sourcePath.length > CONTACT_SUBMISSION_LIMITS.sourcePath.max
    ) {
      throw new BadRequestError('Contact message source path is too long');
    }

    const province = await this.getVietnamProvinceUseCase.execute(
      Number(provinceCode),
      1,
    );
    const canonicalProvinceCode = String(province.code);
    const canonicalProvinceName = province.name.trim();

    if (
      canonicalProvinceName.length <
        CONTACT_SUBMISSION_LIMITS.provinceName.min ||
      canonicalProvinceName.length > CONTACT_SUBMISSION_LIMITS.provinceName.max
    ) {
      throw new BadRequestError('Contact submission province is invalid');
    }

    const submission = await this.repository.create({
      consultation_topic: consultationTopic,
      content,
      full_name: fullName,
      phone,
      province_code: canonicalProvinceCode,
      province_name: canonicalProvinceName,
      source_path: sourcePath,
    });

    await this.contactSubmissionNotificationService.submissionCreated(
      submission,
    );

    return toContactSubmissionResponse(submission);
  }
}
