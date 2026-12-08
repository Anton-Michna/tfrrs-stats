/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Athlete } from '../entities/athlete.entity';
import { DataSource, Repository } from 'typeorm';
import { Team } from '../entities/team.entity';
import { Meet } from '../entities/meet.entity';
import { Result } from '../entities/result.entity';
import {
  AthleteResult,
  HeadToHeadAthlete,
  HeadToHeadRace,
  HeadToHeadResult,
  HeadToHeadWinner,
  SingleMeetAthleteResult,
  TopKAverageResult,
} from './data-types';

@Injectable()
export class DataService {
  constructor(
    @InjectRepository(Athlete)
    private athleteRepository: Repository<Athlete>,
    @InjectRepository(Team)
    private teamRepository: Repository<Team>,
    @InjectRepository(Meet)
    private meetRepository: Repository<Meet>,
    @InjectRepository(Result)
    private resultRepository: Repository<Result>,
    @InjectDataSource() private dataSource: DataSource,
  ) {}

  async getAthleteResults(
    athleteId: number,
    sortBy: 'time' | 'date' = 'time',
  ): Promise<Record<string, AthleteResult[]>> {
    const queryBuilder = this.resultRepository
      .createQueryBuilder('result')
      .leftJoinAndSelect('result.athlete', 'athlete')
      .leftJoinAndSelect('result.team', 'team')
      .leftJoinAndSelect('result.meet', 'meet')
      .where('athlete.id = :athleteId', { athleteId });

    if (sortBy === 'date') {
      queryBuilder.orderBy('meet.date', 'DESC');
    } else {
      queryBuilder.orderBy('result.time', 'ASC');
    }

    const results = await queryBuilder.getMany();

    const mapped = results.map((result) => ({
      athleteName: result.athlete.name,
      sport: 'Cross Country',
      gender: result.team.gender,
      teamId: result.team.id,
      teamName: result.team.name,
      meetName: result.meet.name,
      event: result.event,
      time: result.time,
      place: result.place,
    }));

    // Group by event
    const grouped: Record<string, AthleteResult[]> = {};
    mapped.forEach((result) => {
      const event = result.event || 'Unknown';
      if (!grouped[event]) {
        grouped[event] = [];
      }
      grouped[event].push(result);
    });

    return grouped;
  }

  async searchTeams(
    query: string,
  ): Promise<{ id: number; name: string; gender: string; sport: string }[]> {
    const teams = await this.teamRepository
      .createQueryBuilder('team')
      .select(['team.id', 'team.name', 'team.gender', 'team.sport'])
      .where('LOWER(team.name) LIKE LOWER(:query)', { query: `%${query}%` })
      .orderBy(
        `CASE 
          WHEN LOWER(team.name) = LOWER(:exactMatch) THEN 1
          WHEN LOWER(team.name) LIKE LOWER(:startsWithMatch) THEN 2
          ELSE 3
        END`,
      )
      .addOrderBy('team.name', 'ASC')
      .setParameter('exactMatch', query)
      .setParameter('startsWithMatch', `${query}%`)
      .limit(10)
      .getMany();

    return teams.map((team) => ({
      id: team.id,
      name: team.name,
      gender: team.gender,
      sport: team.sport,
    }));
  }

  async searchAthletes(
    query: string,
  ): Promise<{ id: number; name: string; gender: string; teamName: string }[]> {
    const athletes = await this.athleteRepository
      .createQueryBuilder('athlete')
      .leftJoin('athlete.team', 'team')
      .select(['athlete.id', 'athlete.name', 'team.name', 'team.gender'])
      .where('LOWER(athlete.name) LIKE LOWER(:query)', { query: `%${query}%` })
      .orderBy(
        `CASE 
          WHEN LOWER(athlete.name) = LOWER(:exactMatch) THEN 1
          WHEN LOWER(athlete.name) LIKE LOWER(:startsWithMatch) THEN 2
          ELSE 3
        END`,
      )
      .addOrderBy('athlete.name', 'ASC')
      .setParameter('exactMatch', query)
      .setParameter('startsWithMatch', `${query}%`)
      .limit(10)
      .getMany();

    const result = athletes.map((athlete) => ({
      id: athlete.id,
      name: athlete.name,
      gender: athlete.team?.gender || 'Unknown',
      teamName: athlete.team?.name || 'Unknown',
    }));

    return result;
  }

  async getFastestTeamAverages(params: {
    teamId: number;
    distance: string;
    sport: string;
    athleteCount: 5 | 7 | 9;
    resultCount: number;
  }): Promise<TopKAverageResult[]> {
    const { teamId, distance, sport, athleteCount, resultCount } = params;

    const rows = await this.dataSource
      .createQueryBuilder()
      .select('ranked."meetId"')
      .addSelect('ranked."meetName"')
      .addSelect(`AVG(ranked."timeSeconds")`, 'averageTimeSeconds')
      .addSelect(
        `array_agg(
        json_build_object(
          'athleteName', ranked."athleteName",
          'athleteId', ranked."athleteId",
          'time', ranked.time,
          'place', ranked.place
        ) ORDER BY ranked."timeSeconds" ASC
      )`,
        'athleteResults',
      )
      .from((subQuery) => {
        return subQuery
          .select('r.time', 'time')
          .addSelect('r."timeSeconds"', 'timeSeconds')
          .addSelect('r.place', 'place')
          .addSelect('r."meetId"', 'meetId')
          .addSelect('m.name', 'meetName')
          .addSelect('a.name', 'athleteName')
          .addSelect('a.id', 'athleteId')
          .addSelect(
            `ROW_NUMBER() OVER (PARTITION BY r."meetId" ORDER BY r."timeSeconds" ASC)`,
            'rn',
          )
          .addSelect(
            'COUNT(*) OVER (PARTITION BY r."meetId")',
            'meetResultCount',
          )
          .from(Team, 't')
          .innerJoin(
            Result,
            'r',
            'r.teamId = t.id AND r."timeSeconds" IS NOT NULL',
          )
          .innerJoin(Athlete, 'a', 'a.id = r.athleteId')
          .innerJoin(Meet, 'm', 'm.id = r.meetId')
          .where('t.id = :teamId', { teamId })
          .andWhere('r.event = :distance', { distance })
          .andWhere('t.sport = :sport', { sport });
      }, 'ranked')
      .where('ranked.rn <= :limit', { limit: athleteCount })
      .andWhere('ranked."meetResultCount" >= :athleteCount', { athleteCount })
      .groupBy('ranked."meetId"')
      .addGroupBy('ranked."meetName"')
      .orderBy('"averageTimeSeconds"', 'ASC')
      .limit(resultCount)
      .getRawMany();

    return rows.map((row) => ({
      meetName: row.meetName,
      averageTime: this.secondsToTime(parseFloat(row.averageTimeSeconds)),
      athleteResults: row.athleteResults.map((r: SingleMeetAthleteResult) => ({
        athleteName: r.athleteName,
        athleteId: r.athleteId,
        time: r.time,
        place: r.place,
      })),
    }));
  }

  async getTeamDistancePossibilities(teamId: number): Promise<string[]> {
    const distances = await this.resultRepository
      .createQueryBuilder('r')
      .select('DISTINCT r.event', 'distance')
      .innerJoin('r.team', 't')
      .where('t.id = :teamId', { teamId })
      .getRawMany<{ distance: string }>();

    return distances.map((d) => d.distance);
  }

  async getHeadToHead(
    athleteAId: number,
    athleteBId: number,
  ): Promise<HeadToHeadResult | null> {
    const athletes = await this.athleteRepository
      .createQueryBuilder('athlete')
      .leftJoinAndSelect('athlete.team', 'team')
      .where('athlete.id IN (:...ids)', { ids: [athleteAId, athleteBId] })
      .getMany();

    const toInfo = (id: number): HeadToHeadAthlete | null => {
      const a = athletes.find((x) => x.id === id);
      if (!a) return null;
      return {
        id: a.id,
        name: a.name,
        teamId: a.team?.id ?? null,
        teamName: a.team?.name ?? 'Unknown',
        gender: a.team?.gender ?? 'Unknown',
      };
    };
    const athleteA = toInfo(athleteAId);
    const athleteB = toInfo(athleteBId);
    if (!athleteA || !athleteB) return null;

    // A "race" is the same meet and the same event (distance); both athletes
    // must have a result in it.
    const rows = await this.dataSource
      .createQueryBuilder()
      .select('m.id', 'meetId')
      .addSelect('m.name', 'meetName')
      .addSelect(`to_char(m.date, 'YYYY-MM-DD')`, 'meetDate')
      .addSelect('ra.event', 'event')
      .addSelect('ra.time', 'timeA')
      .addSelect('ra."timeSeconds"', 'secondsA')
      .addSelect('ra.place', 'placeA')
      .addSelect('rb.time', 'timeB')
      .addSelect('rb."timeSeconds"', 'secondsB')
      .addSelect('rb.place', 'placeB')
      .from(Result, 'ra')
      .innerJoin(
        Result,
        'rb',
        'rb."meetId" = ra."meetId" AND rb.event = ra.event',
      )
      .innerJoin(Meet, 'm', 'm.id = ra."meetId"')
      .where('ra."athleteId" = :athleteAId', { athleteAId })
      .andWhere('rb."athleteId" = :athleteBId', { athleteBId })
      // A DNS, SCR (scratched) or ENR (entered, no result) means they never actually raced each other.
      .andWhere(`UPPER(TRIM(ra.time)) NOT IN ('DNS', 'SCR', 'ENR')`)
      .andWhere(`UPPER(TRIM(rb.time)) NOT IN ('DNS', 'SCR', 'ENR')`)
      .orderBy('m.date', 'DESC')
      .addOrderBy('m.id', 'DESC')
      .getRawMany<{
        meetId: number;
        meetName: string;
        meetDate: string;
        event: string;
        timeA: string;
        secondsA: number | null;
        placeA: number;
        timeB: string;
        secondsB: number | null;
        placeB: number;
      }>();

    const races: HeadToHeadRace[] = rows.map((row) => {
      const secondsA = row.secondsA === null ? null : Number(row.secondsA);
      const secondsB = row.secondsB === null ? null : Number(row.secondsB);
      const placeA = Number(row.placeA);
      const placeB = Number(row.placeB);
      const gapSeconds =
        secondsA !== null && secondsB !== null
          ? Math.round((secondsB - secondsA) * 100) / 100
          : null;
      return {
        meetId: Number(row.meetId),
        meetName: row.meetName,
        meetDate: row.meetDate,
        event: row.event,
        timeA: row.timeA,
        placeA,
        timeB: row.timeB,
        placeB,
        gapSeconds,
        winner: this.headToHeadWinner(secondsA, placeA, secondsB, placeB),
      };
    });

    return {
      athleteA,
      athleteB,
      winsA: races.filter((r) => r.winner === 'A').length,
      winsB: races.filter((r) => r.winner === 'B').length,
      ties: races.filter((r) => r.winner === 'tie').length,
      races,
    };
  }

  // Faster time wins; a finisher beats a non-finisher (no time, or place 0
  // which the scraper stores for DNF). Equal times fall back to place.
  private headToHeadWinner(
    secondsA: number | null,
    placeA: number,
    secondsB: number | null,
    placeB: number,
  ): HeadToHeadWinner {
    const finishedA = secondsA !== null && placeA > 0;
    const finishedB = secondsB !== null && placeB > 0;
    if (finishedA && !finishedB) return 'A';
    if (finishedB && !finishedA) return 'B';
    if (!finishedA && !finishedB) return 'tie';
    if (secondsA! < secondsB!) return 'A';
    if (secondsB! < secondsA!) return 'B';
    if (placeA < placeB) return 'A';
    if (placeB < placeA) return 'B';
    return 'tie';
  }

  private secondsToTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    const centiseconds = Math.round((seconds % 1) * 100);

    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
  }
}
