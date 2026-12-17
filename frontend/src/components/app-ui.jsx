import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Textarea } from './ui/textarea.jsx';
import { NativeSelect } from './ui/native-select.jsx';
import { Label } from './ui/label.jsx';
import { Switch } from './ui/switch.jsx';
import { Card } from './ui/card.jsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible.jsx';
import { Alert, AlertDescription } from './ui/alert.jsx';
import { Progress } from './ui/progress.jsx';
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './ui/table.jsx';

// Retain native form submission/event contracts while using shadcn primitives.
export function AppButton({ className = '', variant, size, ...props }) {
  const ghost = /text-button|brand|signout|inspect|trash|handle|chip-name|mobile-detail-back/.test(
    className,
  );
  const chosen =
    variant || (className.includes('primary') ? 'default' : ghost ? 'ghost' : 'outline');
  return (
    <Button
      variant={chosen}
      size={size || 'sm'}
      className={cn(
        className,
        'min-h-8',
        ghost && 'border-0',
        /handle|inspect|trash/.test(className) && 'size-8 min-h-8 p-0',
        className.includes('danger') && 'text-destructive',
        /brand|chip-name|block-list-item|exercise-chip/.test(className) &&
          'h-auto whitespace-normal',
        className.includes('current') && 'bg-accent text-accent-foreground',
      )}
      {...props}
    />
  );
}
export function AppInput({ type, className, onChange, ...props }) {
  if (type === 'checkbox')
    return (
      <Switch
        className={className}
        {...props}
        onCheckedChange={(checked) => onChange?.({ target: { checked: checked === true } })}
      />
    );
  return (
    <Input
      type={type}
      className={cn('h-8 min-h-8 text-sm', className)}
      onChange={onChange}
      {...props}
    />
  );
}
export function AppTextarea({ className, ...props }) {
  return <Textarea className={cn('min-h-20 text-sm', className)} {...props} />;
}
export function AppSelect({ className, ...props }) {
  return <NativeSelect className={cn('h-8 min-h-8 w-full', className)} {...props} />;
}
export function AppLabel({ className, ...props }) {
  return (
    <Label
      className={cn(
        'flex flex-col items-stretch gap-1.5 text-xs font-medium',
        className,
        /check/.test(className || '') && 'flex-row items-center',
      )}
      {...props}
    />
  );
}
export function AppCard({ className, as, ...props }) {
  return (
    <Card as={as} className={cn('block gap-0 rounded-lg p-4 shadow-none', className)} {...props} />
  );
}
export function AppProgress({ max = 100, value = 0, ...props }) {
  return <Progress value={max > 0 ? (value / max) * 100 : 0} {...props} />;
}
export function Disclosure({ children, className, open, ...props }) {
  const [expanded, setExpanded] = useState(!!open);
  const parts = React.Children.toArray(children),
    title = parts.find((x) => React.isValidElement(x) && x.type === 'summary');
  return (
    <Collapsible
      open={expanded}
      onOpenChange={setExpanded}
      className={cn('ui-disclosure', className)}
      {...props}
    >
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ui-disclosure-trigger h-auto min-h-8 px-0 py-1 text-xs"
        >
          <ChevronRight className="size-3.5" />
          {title?.props.children || 'Details'}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>{parts.filter((x) => x !== title)}</CollapsibleContent>
    </Collapsible>
  );
}

export function AppAlert({ children, className, ...props }) {
  return (
    <Alert variant="destructive" className={cn('my-2', className)} {...props}>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
