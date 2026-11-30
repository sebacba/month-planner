import { describeContratoCatalogoRepository } from '../../../../testing/contracts/catalogo-repository.contract';
import { InMemoryCatalogoRepository } from './in-memory-catalogo.repository';

describeContratoCatalogoRepository('en memoria', async () => new InMemoryCatalogoRepository());
