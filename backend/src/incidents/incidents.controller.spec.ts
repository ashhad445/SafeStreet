import { Test, TestingModule } from '@nestjs/testing';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { QueryIncidentsDto } from './dto/query-incidents.dto';
import {
  AssignIncidentDto,
  OverrideClassificationDto,
  UpdateIncidentStatusDto,
} from './dto/update-incident.dto';

describe('IncidentsController', () => {
  let controller: IncidentsController;
  let service: IncidentsService;

  const mockService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findMyCincidents: jest.fn(),
    findAssigned: jest.fn(),
    findForMap: jest.fn(),
    findNearby: jest.fn(),
    findOne: jest.fn(),
    updateStatus: jest.fn(),
    assign: jest.fn(),
    overrideClassification: jest.fn(),
    addPhoto: jest.fn(),
    findHeatmap: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [IncidentsController],
      providers: [
        {
          provide: IncidentsService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<IncidentsController>(IncidentsController);
    service = module.get<IncidentsService>(IncidentsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create an incident', async () => {
      const dto: CreateIncidentDto = { title: 'Test', description: 'Test', latitude: 0, longitude: 0 };
      mockService.create.mockResolvedValue({ id: '1' });
      expect(await controller.create(dto, { id: 'user1' })).toEqual({ id: '1' });
      expect(mockService.create).toHaveBeenCalledWith(dto, { id: 'user1' });
    });
  });

  describe('findAll', () => {
    it('should find all incidents', async () => {
      const query: QueryIncidentsDto = { page: 1, limit: 10 };
      mockService.findAll.mockResolvedValue({ data: [], total: 0 });
      expect(await controller.findAll(query)).toEqual({ data: [], total: 0 });
    });
  });

  describe('findMy', () => {
    it('should find my incidents', async () => {
      mockService.findMyCincidents.mockResolvedValue([]);
      expect(await controller.getMy('user1')).toEqual([]);
    });
  });

  describe('findAssigned', () => {
    it('should find assigned incidents', async () => {
      mockService.findAssigned.mockResolvedValue([]);
      expect(await controller.getAssigned('worker1')).toEqual([]);
    });
  });

  describe('findMapData', () => {
    it('should return map data', async () => {
      mockService.findForMap.mockResolvedValue([]);
      expect(await controller.getMap({})).toEqual([]);
    });
  });

  describe('getHeatmap', () => {
    it('should return heatmap data', async () => {
      mockService.findHeatmap.mockResolvedValue([]);
      expect(await controller.getHeatmap()).toEqual([]);
    });
  });

  describe('findNearby', () => {
    it('should return nearby incidents', async () => {
      mockService.findNearby.mockResolvedValue([]);
      expect(await controller.findNearby(0, 0)).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return one incident', async () => {
      mockService.findOne.mockResolvedValue({ id: '1' });
      expect(await controller.findOne('1')).toEqual({ id: '1' });
    });
  });

  describe('updateStatus', () => {
    it('should update status', async () => {
      const dto: UpdateIncidentStatusDto = { status: 'IN_PROGRESS' };
      mockService.updateStatus.mockResolvedValue({ id: '1' });
      expect(await controller.updateStatus('1', dto, { id: 'user1' })).toEqual({ id: '1' });
    });
  });

  describe('assignWorker', () => {
    it('should assign worker', async () => {
      const dto: AssignIncidentDto = { workerId: 'worker1' };
      mockService.assign.mockResolvedValue({ id: '1' });
      expect(await controller.assign('1', dto)).toEqual({ id: '1' });
    });
  });

  describe('overrideClassification', () => {
    it('should override classification', async () => {
      const dto: OverrideClassificationDto = { category: 'POTHOLE', priority: 'HIGH', department: 'ROADS' };
      mockService.overrideClassification.mockResolvedValue({ id: '1' });
      expect(await controller.override('1', dto, { id: 'admin1' })).toEqual({ id: '1' });
    });
  });

  describe('uploadPhotos', () => {
    it('should upload photos', async () => {
      const file = { filename: 'test.jpg' } as any;
      mockService.addPhoto.mockResolvedValue({ id: '1' });
      expect(await controller.uploadPhoto('1', file, 'user1')).toEqual({ id: '1' });
    });
  });
});
