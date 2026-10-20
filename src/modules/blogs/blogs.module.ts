import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BlogsController } from './blogs.controller.js';
import { BlogsService } from './blogs.service.js';
import { Blog, BlogSchema } from './schemas/blog.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Blog.name, schema: BlogSchema }]),
  ],
  controllers: [BlogsController],
  providers: [BlogsService],
  exports: [BlogsService],
})
export class BlogsModule implements OnModuleInit {
  constructor(private readonly blogsService: BlogsService) {}

  async onModuleInit() {
    try {
      await this.blogsService.seedDefaultsIfEmpty();
    } catch (err) {
      console.error('Error seeding initial blogs:', err);
    }
  }
}
