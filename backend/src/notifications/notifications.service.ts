import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  async notify(
    userId: number,
    type: string,
    title: string,
    message: string,
  ): Promise<Notification> {
    const item = this.notificationsRepository.create({
      userId,
      type,
      title,
      message,
    });
    return this.notificationsRepository.save(item);
  }

  async listForUser(userId: number) {
    const items = await this.notificationsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 30,
    });
    const unreadCount = items.filter((n) => n.readAt === null).length;
    return {
      unreadCount,
      items: items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        readAt: n.readAt ? n.readAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
      })),
    };
  }

  async markRead(userId: number, notificationId: number) {
    const item = await this.notificationsRepository.findOne({
      where: { id: notificationId, userId },
    });
    if (!item) {
      throw new NotFoundException('Notification not found');
    }
    if (!item.readAt) {
      item.readAt = new Date();
      await this.notificationsRepository.save(item);
    }
    return { id: item.id, readAt: item.readAt.toISOString() };
  }

  async markAllRead(userId: number) {
    await this.notificationsRepository.update(
      { userId, readAt: IsNull() },
      { readAt: new Date() },
    );
    return { message: 'All notifications marked as read' };
  }
}
