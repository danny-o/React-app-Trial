"use client"
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWorldApp } from '@/contexts/WorldAppContext';
import { useCreateProduct } from '@/hooks/useCreateProduct';
import { useUploadProductImages } from '@/hooks/useUploadProductImages';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const productSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000),
  price: z.number().min(0.01, 'Price must be greater than 0'),
  currency: z.enum(['WLD', 'USD']),
  category_id: z.string().min(1, 'Please select a category'),
  condition: z.enum(['new', 'second-hand']),
  location: z.string().min(2, 'Location is required').max(100),
});

type ProductFormData = z.infer<typeof productSchema>;

export default function ListProductPage() {
  const router = useRouter();
  const { user } = useWorldApp();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [sellerId, setSellerId] = useState<string | null>(null);

  const { uploadImages, uploading } = useUploadProductImages();
  const createProduct = useCreateProduct();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      title: '',
      description: '',
      price: 0,
      currency: 'WLD',
      category_id: '',
      condition: 'new',
      location: '',
    },
  });

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase.from('categories').select('*');
      setCategories(data || []);
    };
    fetchCategories();
    setSellerId(user.id);
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (selectedFiles.length + files.length > 5) {
      toast({
        title: 'Too Many Images',
        description: 'You can upload up to 5 images',
        variant: 'destructive',
      });
      return;
    }
    setSelectedFiles(prev => [...prev, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrls(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ProductFormData) => {
    if (!user?.id || !sellerId) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to continue',
        variant: 'destructive',
      });
      return;
    }
    if (selectedFiles.length === 0) {
      toast({
        title: 'Images Required',
        description: 'Please upload at least one image',
        variant: 'destructive',
      });
      return;
    }
    try {
      const imageUrls = await uploadImages(selectedFiles);
      const product = await createProduct.mutateAsync({
        title: data.title,
        description: data.description,
        price: data.price,
        currency: data.currency,
        category_id: data.category_id,
        condition: data.condition,
        location: data.location,
        images: imageUrls,
        seller_id: sellerId,
      });
      router.push(`/list-product/${product.id}/payment`);
    } catch (error) {
      console.error('Failed to create product:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container max-w-2xl mx-auto p-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>List Your Product</CardTitle>
            <CardDescription>Fill in the details to create your listing</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* ...existing code for form fields and image upload... */}
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={uploading || createProduct.isPending}
                >
                  {uploading || createProduct.isPending ? 'Creating...' : 'Continue to Payment'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
