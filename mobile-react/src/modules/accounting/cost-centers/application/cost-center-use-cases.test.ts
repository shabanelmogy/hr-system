import type { CostCenterRepository } from '../domain/repositories/cost-center-repository';
import { createCostCenterUseCases } from './cost-center-use-cases';

function createRepositoryMock(): jest.Mocked<CostCenterRepository> {
  return {
    getPage: jest.fn(),
    getLookup: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    restore: jest.fn(),
  };
}

describe('cost center application use cases', () => {
  it('delegates lookup reads through the repository port', async () => {
    const repository = createRepositoryMock();
    const lookup = [{ id: 3, code: 'CC-FIN', nameEn: 'Finance', nameAr: 'المالية' }];
    repository.getLookup.mockResolvedValue(lookup);
    const useCases = createCostCenterUseCases(repository);

    await expect(useCases.getLookup()).resolves.toBe(lookup);
    expect(repository.getLookup).toHaveBeenCalledTimes(1);
  });

  it('normalizes create, update, and bulk writes before repository delegation', async () => {
    const repository = createRepositoryMock();
    repository.create.mockResolvedValue({} as never);
    repository.update.mockResolvedValue({} as never);
    repository.bulkCreate.mockResolvedValue({ createdCount: 1 });
    const useCases = createCostCenterUseCases(repository);
    const request = {
      code: ' cc-hq ',
      nameEn: ' Headquarters ',
      nameAr: ' الإدارة العامة ',
    };
    const normalized = {
      code: 'CC-HQ',
      nameEn: 'Headquarters',
      nameAr: 'الإدارة العامة',
    };

    await useCases.save({ id: null, request });
    await useCases.save({ id: 9, request });
    await useCases.bulkCreate([request]);

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining(normalized));
    expect(repository.update).toHaveBeenCalledWith(9, expect.objectContaining(normalized));
    expect(repository.bulkCreate).toHaveBeenCalledWith([expect.objectContaining(normalized)]);
  });
});
