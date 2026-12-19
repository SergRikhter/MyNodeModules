import dbConnect from "./db.modules";
import { IHealthCheck } from '../applications/types/health.types';
import { RabbitMQModule} from "./rabbitmq/rabbitmq.modules";
import { RedisConnection } from "./redis.modules";

const rabbit = new RabbitMQModule();
const services = [
    { service: 'Database',    execute: dbConnect },
    { service: 'ServerCache', execute: RedisConnection },
    { service: 'RabbitMQ',    execute: () => rabbit.checkRabbitMQHealth() }
];

/**
 * Result HealthCheck function
 * @param results:PromiseSettledResult<boolean>[]
 * @returns {{ IHealthCheck[] }}
 */
const promiseResult = (results: PromiseSettledResult<boolean>[]): IHealthCheck[] => {
    return results.map((result, index) => {
        const connected = result.status === 'fulfilled' && result.value === true;
        return {
            service: services[index].service,
            status: connected ? 'CONNECTED' : 'DISCONNECTED',
            ...(result.status === 'rejected' ? { reason: result.reason } : {})
        };
    });
}

/**
 * Main HealthCheck function
 * @returns {{ IHealthCheck[] }}
 */
export const checkInfrastructure = async () => {
    const results = await Promise.allSettled(services.map(({ execute }) => execute()));
    const report  = await promiseResult(results);
    return {
        services : report,
        healthy  : report.every(({ status }) => status) 
    };
};





