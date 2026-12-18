import type { BranchRepository } from '../domain/repositories/branch-repository';
import { createBranchUseCases } from './branch-use-cases';

function createRepositoryMock(): jest.Mocked<BranchRepository> {
  return {
    getPage: jest.fn(),
    getLookup: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    restore: jest.fn(),
    close: jest.fn(),
    reopen: jest.fn(),
  };
}

describe('branch application use cases', () => {
  it('delegates lookup reads through the repository port', async () => {
    const repository = createRepositoryMock();
    const lookup = [{ id: 4, code: 'BR-04', nameEn: 'Cairo', nameAr: 'القاهرة' }];
    repository.getLookup.mockResolvedValue(lookup);
    const useCases = createBranchUseCases(repository);

    await expect(useCases.getLookup()).resolves.toBe(lookup);
    expect(repository.getLookup).toHaveBeenCalledTimes(1);
  });

  it('normalizes create, update, and bulk writes before repository delegation', async () => {
    const repository = createRepositoryMock();
    repository.create.mockResolvedValue({} as never);
    repository.update.mockResolvedValue({} as never);
    repository.bulkCreate.mockResolvedValue({ createdCount: 1 });
    const useCases = createBranchUseCases(repository);
    const request = {
      code: ' br-1 ',
      nameEn: ' Cairo ',
      nameAr: ' القاهرة ',
      email: ' cairo@example.com ',
      isHeadquarters: true,
    };
    const normalized = {
      code: 'BR-1',
      nameEn: 'Cairo',
      nameAr: 'القاهرة',
      email: 'cairo@example.com',
      isHeadquarters: true,
    };

    await useCases.save({ id: null, request });
    await useCases.save({ id: 7, request });
    await useCases.bulkCreate([request]);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining(normalized));
    expect(repository.update).toHaveBeenCalledWith(7, expect.objectContaining(normalized));
    expect(repository.bulkCreate).toHaveBeenCalledWith([expect.objectContaining(normalized)]);
  });
});
