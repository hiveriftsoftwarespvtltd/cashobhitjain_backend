import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('DatabaseModule');
        const uri = configService.get<string>(
          'database.uri',
          'mongodb://localhost:27017/Cashobhit_db',
        );
        const dbName = configService.get<string>(
          'database.dbName',
          'Cashobhit_db',
        );

        return {
          uri,
          dbName,
          serverSelectionTimeoutMS: 8000,
          autoIndex: configService.get<string>('nodeEnv') !== 'production',
          connectionFactory: (connection: Connection) => {
            connection.on('connected', () => {
              logger.log(`MongoDB connected successfully to ${connection.name}`);
            });

            connection.on('error', (error) => {
              logger.error(`MongoDB connection error: ${error.message}`);
            });

            connection.on('disconnected', () => {
              logger.warn('MongoDB connection lost / disconnected');
            });

            connection.on('reconnected', () => {
              logger.log('MongoDB reconnected successfully');
            });

            return connection;
          },
        };
      },
    }),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
