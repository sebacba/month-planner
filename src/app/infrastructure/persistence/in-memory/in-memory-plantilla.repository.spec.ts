import { describeContratoPlantillaRepository } from '../../../../testing/contracts/plantilla-repository.contract';
import { InMemoryPlantillaRepository } from './in-memory-plantilla.repository';

describeContratoPlantillaRepository('en memoria', async () => new InMemoryPlantillaRepository());
