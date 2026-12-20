import { EndpointError } from 'sdk';
import { createEndpointHandler } from '../lib/endpoint-wrapper.js';
import { progressApi } from '../lib/runtime.js';

export default createEndpointHandler(progressApi, 'deleteProgress', EndpointError);
