import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let service: AnalyticsService;

  const mockService = {
    getSlaCompliance: jest.fn(),
    getVolumeOverTime: jest.fn(),
    getCategoryBreakdown: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        {
          provide: AnalyticsService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getSlaCompliance', () => {
    it('should return SLA compliance', async () => {
      mockService.getSlaCompliance.mockResolvedValue([]);
      expect(await controller.getSlaCompliance()).toEqual([]);
    });
  });

  describe('getVolumeOverTime', () => {
    it('should return volume over time', async () => {
      mockService.getVolumeOverTime.mockResolvedValue([]);
      expect(await controller.getVolumeOverTime()).toEqual([]);
    });
  });

  describe('getCategoryBreakdown', () => {
    it('should return category breakdown', async () => {
      mockService.getCategoryBreakdown.mockResolvedValue([]);
      expect(await controller.getCategoryBreakdown()).toEqual([]);
    });
  });
});
