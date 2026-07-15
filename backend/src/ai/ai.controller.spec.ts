import { Test, TestingModule } from '@nestjs/testing';
import { AIController } from './ai.controller';
import { AIService } from './ai.service';

describe('AIController', () => {
  let controller: AIController;
  let service: AIService;

  const mockService = {
    classifyIncident: jest.fn(),
    findDuplicates: jest.fn(),
    draftResolutionMessage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AIController],
      providers: [
        {
          provide: AIService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<AIController>(AIController);
    service = module.get<AIService>(AIService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('classify', () => {
    it('should classify an incident', async () => {
      mockService.classifyIncident.mockResolvedValue({ category: 'POTHOLE' });
      expect(await controller.classify({ description: 'test' })).toEqual({ category: 'POTHOLE' });
    });
  });

  describe('duplicateCheck', () => {
    it('should find duplicates', async () => {
      mockService.findDuplicates.mockResolvedValue([]);
      expect(await controller.detectDuplicate({ description: 'test', latitude: 0, longitude: 0 })).toEqual([]);
    });
  });

  describe('draftResponse', () => {
    it('should draft a response', async () => {
      mockService.draftResolutionMessage.mockResolvedValue({ message: 'draft' });
      expect(await controller.draftResponse({ incidentType: 'POTHOLE', resolutionNotes: 'Fixed', daysOpen: 1 })).toEqual({ message: 'draft' });
    });
  });
});
