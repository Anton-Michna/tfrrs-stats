import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScraperService } from './scraper/scraper.service';
import { AppController } from './app.controller';
import { Team } from './entities/team.entity';
import { Athlete } from './entities/athlete.entity';
import { Meet } from './entities/meet.entity';
import { Result } from './entities/result.entity';
import { DataService } from './data/data.service';
import { dbSslOption } from './db-ssl';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('DATABASE_URL');
        return {
          type: 'postgres',
          url,
          autoLoadEntities: true,
          synchronize: false,
          ssl: dbSslOption(url),
        };
      },
    }),
    TypeOrmModule.forFeature([Team, Athlete, Meet, Result]),
  ],
  controllers: [AppController],
  providers: [ScraperService, DataService],
})
export class AppModule {}
